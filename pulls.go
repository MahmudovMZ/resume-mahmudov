package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"net/http"
	"net/url"
	"os"
	"slices"
	"strings"
	"time"
)

const (
	author    = "MahmudovMZ"
	pullsFile = "data/pulls.json"
	pageSize  = 100
	listed    = 8 // patches in the list under the cards
	inCV      = 3 // patches without a card in the résumé, so that it stays on one page
)

// pull is a pull request to somebody else's repository.
type pull struct {
	Repo   string `json:"repo"`
	Number int    `json:"number"`
	Title  string `json:"title"`
	Merged bool   `json:"merged"`
}

func (p pull) Key() string  { return fmt.Sprintf("%s#%d", p.Repo, p.Number) }
func (p pull) URL() string  { return fmt.Sprintf("https://github.com/%s/pull/%d", p.Repo, p.Number) }
func (p pull) Name() string { return p.Repo[strings.LastIndexByte(p.Repo, '/')+1:] }

type text struct{ en, ru string }

func (t text) in(lang string) string {
	if lang == "ru" {
		return t.ru
	}
	return t.en
}

// featured pull requests have a card in templates/index.html and a branch in src/opensource.js.
// The text is their short name in the résumé.
var featured = map[string]text{
	"sivchari/kumo#1268":            {"secret replication", "репликация секретов"},
	"sivchari/kumo#1269":            {"tag length limits", "лимиты длины тегов"},
	"cadence-workflow/cadence#8974": {"fuzz tests for mappers", "фаззинг-тесты мапперов"},
	"gvisor/gvisor#18101":           {"TCP bind test", "тест TCP bind"},
	"micromdm/nanomdm#306":          {"PostgreSQL tests in CI", "тесты PostgreSQL в CI"},
}

// projects are described in the résumé; the others are shown by name only.
var projects = map[string]struct {
	name  string
	about text
}{
	"sivchari/kumo":            {"kumo", text{"An AWS emulator in Go.", "Эмулятор AWS на Go."}},
	"cadence-workflow/cadence": {"Cadence", text{"An engine for long-running workflows.", "Движок для долгих процессов."}},
	"gvisor/gvisor":            {"gVisor", text{"A sandbox for containers.", "Песочница для контейнеров."}},
	"micromdm/nanomdm":         {"NanoMDM", text{"A server for Apple devices.", "Сервер для устройств Apple."}},
}

func loadPulls() ([]pull, error) {
	b, err := os.ReadFile(pullsFile)
	if err != nil {
		return nil, err
	}
	var pulls []pull
	if err := json.Unmarshal(b, &pulls); err != nil {
		return nil, fmt.Errorf("%s: %w", pullsFile, err)
	}
	return pulls, nil
}

// updatePulls asks GitHub for the pull requests and rewrites pullsFile.
func updatePulls(ctx context.Context) error {
	ctx, cancel := context.WithTimeout(ctx, time.Minute)
	defer cancel()
	pulls, err := fetchPulls(ctx, "https://api.github.com", os.Getenv("GITHUB_TOKEN"))
	if err != nil {
		return err
	}
	// The pull requests do not disappear all at once: an empty answer is a failure, not news.
	if len(pulls) == 0 {
		return errors.New("GitHub returned no pull requests")
	}
	b, err := json.MarshalIndent(pulls, "", "  ")
	if err != nil {
		return err
	}
	return os.WriteFile(pullsFile, append(b, '\n'), fs.FileMode(0o644))
}

// fetchPulls returns merged pull requests and those in review, newest first.
// Drafts and pull requests closed without merging are left out.
func fetchPulls(ctx context.Context, api, token string) ([]pull, error) {
	var pulls []pull
	for page := 1; ; page++ {
		var res struct {
			Total      int  `json:"total_count"`
			Incomplete bool `json:"incomplete_results"`
			Items      []struct {
				RepoURL string `json:"repository_url"`
				Number  int    `json:"number"`
				Title   string `json:"title"`
				State   string `json:"state"`
				Draft   bool   `json:"draft"`
				Pull    struct {
					MergedAt *time.Time `json:"merged_at"`
				} `json:"pull_request"`
			} `json:"items"`
		}
		q := url.Values{
			"q":        {"type:pr is:public author:" + author + " -user:" + author},
			"sort":     {"created"},
			"order":    {"desc"},
			"per_page": {fmt.Sprint(pageSize)},
			"page":     {fmt.Sprint(page)},
		}
		if err := getJSON(ctx, api+"/search/issues?"+q.Encode(), token, &res); err != nil {
			return nil, err
		}
		if res.Incomplete {
			return nil, errors.New("GitHub returned an incomplete list of pull requests")
		}
		for _, it := range res.Items {
			_, repo, ok := strings.Cut(it.RepoURL, "/repos/")
			if !ok {
				return nil, fmt.Errorf("unexpected repository address %q", it.RepoURL)
			}
			merged := it.Pull.MergedAt != nil
			if merged || it.State == "open" && !it.Draft {
				pulls = append(pulls, pull{Repo: repo, Number: it.Number, Title: it.Title, Merged: merged})
			}
		}
		if len(res.Items) < pageSize || page*pageSize >= res.Total {
			return pulls, nil
		}
	}
}

func getJSON(ctx context.Context, addr, token string, v any) error {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, addr, nil)
	if err != nil {
		return err
	}
	req.Header.Set("Accept", "application/vnd.github+json")
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("GitHub answered %s", resp.Status)
	}
	return json.NewDecoder(resp.Body).Decode(v)
}

// board is what the templates know about the pull requests.
type board struct {
	lang  string
	pulls []pull
}

func count(pulls []pull) (merged, open int) {
	for _, p := range pulls {
		if p.Merged {
			merged++
		} else {
			open++
		}
	}
	return merged, open
}

func (b board) of(repo string) []pull {
	return slices.DeleteFunc(slices.Clone(b.pulls), func(p pull) bool { return p.Repo != repo })
}

// Has reports whether a pull request is merged or in review.
func (b board) Has(key string) bool {
	return slices.ContainsFunc(b.pulls, func(p pull) bool { return p.Key() == key })
}

// States is read by src/opensource.js: true means merged.
func (b board) States() map[string]bool {
	m := map[string]bool{}
	for _, p := range b.pulls {
		m[p.Key()] = p.Merged
	}
	return m
}

// Summary is "Two patches merged, three in review".
func (b board) Summary() string { return capital(summary(b.lang, b.pulls, true)) }

// Brief is "two merged, three in review".
func (b board) Brief() string { return summary(b.lang, b.pulls, false) }

// Status describes the pull requests to one repository.
func (b board) Status(repo string) string {
	pulls := b.of(repo)
	if len(pulls) != 1 {
		return capital(summary(b.lang, pulls, true)) + "."
	}
	return b.State(pulls[0]) + "."
}

func (b board) State(p pull) string {
	if p.Merged {
		return text{"Merged", "Принят"}.in(b.lang)
	}
	return text{"In review", "На ревью"}.in(b.lang)
}

// Scope is "Five patches to four projects".
func (b board) Scope() string {
	repos := map[string]bool{}
	for _, p := range b.pulls {
		repos[p.Repo] = true
	}
	n, m := len(b.pulls), len(repos)
	if b.lang == "ru" {
		return capital(number("ru", n) + " " + plural(n, "патч", "патча", "патчей") + " в " + number("ru", m) + " " + plural(m, "проект", "проекта", "проектов"))
	}
	return capital(number("en", n) + " " + one(n, "patch", "patches") + " to " + number("en", m) + " " + one(m, "project", "projects"))
}

// Others are the newest pull requests without a card.
func (b board) Others() []pull {
	rest := b.others()
	return rest[:min(len(rest), listed)]
}

// More reports whether the list of others is cut.
func (b board) More() bool { return len(b.others()) > listed }

func (b board) others() []pull {
	return slices.DeleteFunc(slices.Clone(b.pulls), func(p pull) bool { _, ok := featured[p.Key()]; return ok })
}

// AllURL opens every such pull request on GitHub.
func (b board) AllURL() string {
	return "https://github.com/pulls?" + url.Values{"q": {"is:pr author:" + author + " -user:" + author}}.Encode()
}

type cvLink struct{ Text, URL string }
type cvGroup struct {
	Label string
	Links []cvLink
}
type cvRow struct {
	Name, About string
	Groups      []cvGroup
}

// CV groups the pull requests by project: featured ones first, merged before those in review.
func (b board) CV() []cvRow {
	rank := func(p pull) int {
		n := 0
		if _, ok := featured[p.Key()]; !ok {
			n = 2
		}
		if !p.Merged {
			n++
		}
		return n
	}
	shown := slices.Clone(b.pulls)
	slices.SortStableFunc(shown, func(x, y pull) int { return rank(x) - rank(y) })
	shown = shown[:len(shown)-max(0, len(b.others())-inCV)]
	var rows []cvRow
	index := map[string]int{}
	for _, p := range shown {
		i, ok := index[p.Repo]
		if !ok {
			i = len(rows)
			index[p.Repo] = i
			row := cvRow{Name: p.Name()}
			if pr, ok := projects[p.Repo]; ok {
				row.Name, row.About = pr.name, pr.about.in(b.lang)
			}
			rows = append(rows, row)
		}
		label := text{"In review", "На ревью"}
		if p.Merged {
			label = text{"Merged", "Принято"}
		}
		link := cvLink{Text: p.Title, URL: p.URL()}
		if t, ok := featured[p.Key()]; ok {
			link.Text = t.in(b.lang)
		}
		g := &rows[i].Groups
		if n := len(*g); n == 0 || (*g)[n-1].Label != label.in(b.lang) {
			*g = append(*g, cvGroup{Label: label.in(b.lang)})
		}
		last := &(*g)[len(*g)-1]
		last.Links = append(last.Links, link)
	}
	return rows
}

// summary counts pull requests in words: "two patches merged, three in review".
func summary(lang string, pulls []pull, noun bool) string {
	merged, open := count(pulls)
	var parts []string
	add := func(n int, ru, en string) {
		if n == 0 {
			return
		}
		s := number(lang, n)
		if noun && len(parts) == 0 {
			if lang == "ru" {
				s += " " + plural(n, "патч", "патча", "патчей")
			} else {
				s += " " + one(n, "patch", "patches")
			}
		}
		parts = append(parts, s+" "+text{en, ru}.in(lang))
	}
	add(merged, plural(merged, "принят", "приняты", "принято"), "merged")
	add(open, "на ревью", "in review")
	return strings.Join(parts, ", ")
}

func number(lang string, n int) string {
	words := []string{"zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"}
	if lang == "ru" {
		words = []string{"ноль", "один", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять", "десять"}
	}
	if n < len(words) {
		return words[n]
	}
	return fmt.Sprint(n)
}

func one(n int, single, many string) string {
	if n == 1 {
		return single
	}
	return many
}

// plural picks the Russian form: 1 патч, 2 патча, 5 патчей.
func plural(n int, one, few, many string) string {
	switch {
	case n%100 >= 11 && n%100 <= 14:
		return many
	case n%10 == 1:
		return one
	case n%10 >= 2 && n%10 <= 4:
		return few
	}
	return many
}

func capital(s string) string {
	r := []rune(s)
	if len(r) == 0 {
		return s
	}
	return strings.ToUpper(string(r[0])) + string(r[1:])
}
