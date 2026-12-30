// Command resume-mahmudov renders templates/ into static pages for GitHub Pages.
// Every page exists in English (root) and Russian (ru/).
package main

import (
	"fmt"
	"html/template"
	"log"
	"os"
	"path/filepath"

	"github.com/evanw/esbuild/pkg/api"
)

type page struct {
	Name string // file name without extension, also used by the menu
	Lang string
	Root string // path from the page to the site root
	Base string // layout template
	Alt  string // the same page in the other language
}

func main() {
	if err := build(); err != nil {
		log.Fatal(err)
	}
}

func build() error {
	if err := bundle(); err != nil {
		return err
	}
	for _, lang := range []string{"en", "ru"} {
		for _, name := range []string{"index", "portfolio", "opensource", "about", "cv"} {
			p := page{Name: name, Lang: lang, Alt: "ru/" + name + ".html", Base: "layout.html"}
			if name == "index" {
				p.Base = "base.html"
			}
			dir := "."
			if lang == "ru" {
				dir, p.Root, p.Alt = "ru", "../", "../"+name+".html"
			}
			if err := render(dir, p); err != nil {
				return fmt.Errorf("render %s/%s: %w", lang, name, err)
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
		Target:            api.ES2020,
		Write:             true,
	})
	if len(res.Errors) > 0 {
		return fmt.Errorf("bundle: %s", res.Errors[0].Text)
	}
	return nil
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
	}
	tmpl, err := template.New(p.Base).Funcs(funcs).
		ParseFiles("templates/"+p.Base, "templates/parts.html", "templates/icons.html", "templates/"+p.Name+".html")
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
