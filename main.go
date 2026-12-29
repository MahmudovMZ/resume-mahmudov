// Command resume-mahmudov renders templates/ into static pages for GitHub Pages.
// Every page exists in English (root) and Russian (ru/).
package main

import (
	"fmt"
	"html/template"
	"log"
	"os"
	"path/filepath"
)

type page struct {
	Name string // file name without extension, also used by the menu
	Lang string
	Root string // path from the page to the site root
	Alt  string // the same page in the other language
}

func main() {
	if err := build(); err != nil {
		log.Fatal(err)
	}
}

func build() error {
	for _, lang := range []string{"en", "ru"} {
		for _, name := range []string{"index", "portfolio", "about", "cv"} {
			p := page{Name: name, Lang: lang, Alt: "ru/" + name + ".html"}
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
	tmpl, err := template.New("layout.html").Funcs(funcs).
		ParseFiles("templates/layout.html", "templates/parts.html", "templates/"+p.Name+".html")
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
