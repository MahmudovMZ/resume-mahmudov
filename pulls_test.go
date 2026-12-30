package main

import (
	"fmt"
	"net/http"
	"net/http/httptest"
	"reflect"
	"strings"
	"testing"
)

func some(merged, open int) []pull {
	var ps []pull
	for i := range merged + open {
		ps = append(ps, pull{Repo: "a/b", Number: i, Merged: i < merged})
	}
	return ps
}

func TestSummary(t *testing.T) {
	for _, c := range []struct {
		merged, open int
		en, ru       string
	}{
		{2, 3, "Two patches merged, three in review", "Два патча приняты, три на ревью"},
		{1, 1, "One patch merged, one in review", "Один патч принят, один на ревью"},
		{5, 0, "Five patches merged", "Пять патчей принято"},
		{0, 1, "One patch in review", "Один патч на ревью"},
		{12, 21, "12 patches merged, 21 in review", "12 патчей принято, 21 на ревью"},
		{21, 0, "21 patches merged", "21 патч принят"},
	} {
		for lang, want := range map[string]string{"en": c.en, "ru": c.ru} {
			if got := (board{lang, some(c.merged, c.open)}).Summary(); got != want {
				t.Errorf("%s %d+%d: got %q, want %q", lang, c.merged, c.open, got, want)
			}
		}
	}
}

func TestFetchPulls(t *testing.T) {
	item := func(repo string, n int, state, merged string, draft bool) string {
		return fmt.Sprintf(`{"repository_url":"https://api.github.com/repos/%s","number":%d,"title":"t","state":%q,"draft":%t,"pull_request":{"merged_at":%s}}`, repo, n, state, draft, merged)
	}
	body := `{"total_count":4,"items":[` + strings.Join([]string{
		item("a/open", 1, "open", "null", false),
		item("a/merged", 2, "closed", `"2026-12-28T10:10:12Z"`, false),
		item("a/closed", 3, "closed", "null", false),
		item("a/draft", 4, "open", "null", true),
	}, ",") + `]}`
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { fmt.Fprint(w, body) }))
	defer srv.Close()

	got, err := fetchPulls(t.Context(), srv.URL, "")
	if err != nil {
		t.Fatal(err)
	}
	want := []pull{{Repo: "a/open", Number: 1, Title: "t"}, {Repo: "a/merged", Number: 2, Title: "t", Merged: true}}
	if !reflect.DeepEqual(got, want) {
		t.Errorf("got %v, want %v", got, want)
	}

	body = `{"total_count":4,"incomplete_results":true,"items":[]}`
	if _, err := fetchPulls(t.Context(), srv.URL, ""); err == nil {
		t.Error("an incomplete list must be an error")
	}
}

func TestCV(t *testing.T) {
	pulls := append(some(5, 0),
		pull{Repo: "micromdm/nanomdm", Number: 306},
		pull{Repo: "sivchari/kumo", Number: 1268, Merged: true},
	)
	var names []string
	links := 0
	for _, r := range (board{"en", pulls}).CV() {
		names = append(names, r.Name)
		for _, g := range r.Groups {
			links += len(g.Links)
		}
	}
	if want := []string{"kumo", "NanoMDM", "b"}; !reflect.DeepEqual(names, want) {
		t.Errorf("got %v, want %v", names, want)
	}
	if links != 2+inCV {
		t.Errorf("got %d links, want %d", links, 2+inCV)
	}
}
