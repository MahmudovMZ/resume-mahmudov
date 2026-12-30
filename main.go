// Command resume-mahmudov renders templates/ into static pages for GitHub Pages.
// Every page exists in English (root) and Russian (ru/).
//
// With -update it first asks GitHub for my pull requests, with -pdf it prints the résumé pages to PDF.
package main

import (
	"context"
	"crypto/sha256"
	"flag"
	"fmt"
	"html/template"
	"log"
	"os"
	"path/filepath"

	"github.com/evanw/esbuild/pkg/api"
)

type page struct {
	Name   string // file name without extension
	Lang   string
	Root   string // path from the page to the site root
	Alt    string // the same page in the other language
	Target string // section of the home page an old address leads to
	Pulls  board  // pull requests to other projects
}

func main() {
	update := flag.Bool("update", false, "ask GitHub for the pull requests first")
	pdf := flag.Bool("pdf", false, "print the résumé pages to PDF")
	flag.Parse()
	if err := run(context.Background(), *update, *pdf); err != nil {
		log.Fatal(err)
	}
}

func run(ctx context.Context, update, pdf bool) error {
	if update {
		if err := updatePulls(ctx); err != nil {
			return fmt.Errorf("update pull requests: %w", err)
		}
	}
	if err := build(); err != nil {
		return err
	}
	if pdf {
		return printCVs(ctx)
	}
	return nil
}

func build() error {
	pulls, err := loadPulls()
	if err != nil {
		return err
	}
	if err := bundle(); err != nil {
		return err
	}
	for _, lang := range []string{"en", "ru"} {
		for _, p := range []page{
			{Name: "index"},
			{Name: "cv"},
			{Name: "portfolio", Target: "sso-auth"},
			{Name: "about", Target: "me"},
		} {
			dir := "."
			p.Lang, p.Alt, p.Pulls = lang, "ru/"+p.Name+".html", board{lang, pulls}
			if lang == "ru" {
				dir, p.Root, p.Alt = "ru", "../", "../"+p.Name+".html"
			}
			if err := render(dir, p); err != nil {
				return fmt.Errorf("render %s/%s: %w", lang, p.Name, err)
			}
		}
	}
	return nil
}

// bundle packs src/site.js together with GSAP into one file.
func bundle() error {
	res := api.Build(api.BuildOptions{
		EntryPoints:       []string{"src/site.js"},
		Outfile:           "assets/site.js",
		Bundle:            true,
		MinifyWhitespace:  true,
		MinifyIdentifiers: true,
		MinifySyntax:      true,
		Target:            api.ES2022,
		Loader:            map[string]api.Loader{".svg": api.LoaderText},
		Write:             true,
	})
	if len(res.Errors) > 0 {
		return fmt.Errorf("bundle: %s", res.Errors[0].Text)
	}
	return nil
}

// asset returns the address of a file with a mark of its content,
// so that browsers never keep an old copy after the site changes.
func asset(root, name string) (string, error) {
	b, err := os.ReadFile("assets/" + name)
	if err != nil {
		return "", err
	}
	sum := sha256.Sum256(b)
	return fmt.Sprintf("%sassets/%s?v=%x", root, name, sum[:4]), nil
}

func render(dir string, p page) (err error) {
	funcs := template.FuncMap{
		// t picks the text for the language of the page.
		"t": func(en, ru string) string {
			if p.Lang == "ru" {
				return ru
			}
			return en
		},
		"asset": func(name string) (string, error) { return asset(p.Root, name) },
	}
	files := []string{"templates/base.html", "templates/art.html", "templates/" + p.Name + ".html"}
	if p.Target != "" {
		files = []string{"templates/moved.html"}
	}
	tmpl, err := template.New(filepath.Base(files[0])).Funcs(funcs).ParseFiles(files...)
	if err != nil {
		return err
	}
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return err
	}
	f, err := os.Create(filepath.Join(dir, p.Name+".html"))
	if err != nil {
		return err
	}
	defer func() {
		if cerr := f.Close(); err == nil {
			err = cerr
		}
	}()
	return tmpl.Execute(f, p)
}
