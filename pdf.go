package main

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"time"
)

// printCVs prints both résumé pages to PDF with Chrome. CHROME sets another browser.
func printCVs(ctx context.Context) error {
	chrome := os.Getenv("CHROME")
	if chrome == "" {
		chrome = "google-chrome"
	}
	for lang, src := range map[string]string{"en": "cv.html", "ru": "ru/cv.html"} {
		if err := printPDF(ctx, chrome, src, "assets/Muhammad-Mahmudov-CV-"+lang+".pdf"); err != nil {
			return fmt.Errorf("print %s: %w", src, err)
		}
	}
	return nil
}

func printPDF(ctx context.Context, chrome, src, dst string) error {
	ctx, cancel := context.WithTimeout(ctx, time.Minute)
	defer cancel()
	in, err := filepath.Abs(src)
	if err != nil {
		return err
	}
	dir, err := os.MkdirTemp("", "cv")
	if err != nil {
		return err
	}
	defer os.RemoveAll(dir)
	out := filepath.Join(dir, "cv.pdf")
	// The sandbox does not start in containers, and the only page opened is our own.
	cmd := exec.CommandContext(ctx, chrome, "--headless", "--no-sandbox", "--disable-gpu", "--user-data-dir="+filepath.Join(dir, "profile"),
		"--virtual-time-budget=5000", "--no-pdf-header-footer", "--print-to-pdf="+out, "file://"+in)
	if msg, err := cmd.CombinedOutput(); err != nil {
		return fmt.Errorf("%w: %s", err, msg)
	}
	b, err := os.ReadFile(out)
	if err != nil {
		return err
	}
	if n := bytes.Count(b, []byte("/Type /Page\n")); n != 1 {
		return errors.New("the résumé must fit one page, got " + fmt.Sprint(n))
	}
	return os.WriteFile(dst, b, 0o644)
}
