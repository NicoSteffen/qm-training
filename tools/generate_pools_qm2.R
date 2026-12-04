# Erzeugt Variantenpools mit echten R-Outputs für QM II (Aufrufe wie in den Folien).
# Aufruf (im Projektordner):  Rscript tools/generate_pools_qm2.R
# Ergebnis: data/qm2/pools/*.json (je 200 Varianten mit eigener Fragestellung, eigenen Daten, eigenem Ergebnis)
#
# Gespeichert werden der Output als Text UND die Kennwerte, aus denen die App Aussagen, Lücken und
# APA-Berichte baut. p-Werte nahe .05 werden vermieden, damit die Entscheidung eindeutig ist.

suppressPackageStartupMessages({ library(jsonlite); library(emmeans) })
options(width = 76, show.signif.stars = TRUE)
invisible(Sys.setlocale("LC_NUMERIC", "C"))
POOL_SIZE <- 200
out_dir <- file.path("data", "qm2", "pools")
dir.create(out_dir, recursive = TRUE, showWarnings = FALSE)

cap  <- function(cmd, x) paste(c(paste(">", cmd), capture.output(print(x))), collapse = "\n")
clear_p <- function(p) all(p < .04 | p > .06)          # eindeutig signifikant / nicht signifikant
save_pool <- function(name, variants) {
  write_json(list(generated = format(Sys.Date()), r_version = R.version.string, variants = variants),
             file.path(out_dir, paste0(name, ".json")), auto_unbox = TRUE, digits = NA)
  cat(name, ":", length(variants), "Varianten\n")
}

# --- Fragestellungen ANOVA ----------------------------------------------------
S_AOV <- list(
  list(text = "Verglichen wird die Symptomverbesserung nach Behandlung mit verschiedenen Medikamenten.", dv = "Verbesserung", uv = "Gruppe", lv = c("Placebo", "MedA", "MedB"), m = 10, s = 3.5),
  list(text = "Verglichen wird die Depressivität (BDI-II) nach verschiedenen Therapieformen.", dv = "BDI", uv = "Therapie", lv = c("KVT", "Tiefenpsych", "Warteliste"), m = 20, s = 6),
  list(text = "Verglichen wird die Anzahl erinnerter Wörter nach verschiedenen Lernstrategien.", dv = "Woerter", uv = "Strategie", lv = c("Bilder", "Geschichte", "Wiederholen"), m = 14, s = 3),
  list(text = "Verglichen wird die Prüfungsangst von Studierenden verschiedener Trainingsgruppen.", dv = "Angst", uv = "Training", lv = c("Achtsamkeit", "Atmung", "Kontrolle"), m = 30, s = 7),
  list(text = "Verglichen wird die Schlafqualität bei verschiedenen Abendroutinen.", dv = "Schlaf", uv = "Routine", lv = c("Handy", "Lesen", "Meditation", "Sport"), m = 12, s = 3),
  list(text = "Verglichen wird die Reaktionszeit (ms) unter verschiedenen Lärmbedingungen.", dv = "Reaktion", uv = "Laerm", lv = c("hoch", "mittel", "ruhig"), m = 420, s = 45),
  list(text = "Verglichen wird die Arbeitszufriedenheit in verschiedenen Arbeitsmodellen.", dv = "Zufrieden", uv = "Modell", lv = c("Buero", "Homeoffice", "Hybrid"), m = 60, s = 11),
  list(text = "Verglichen wird das Stresserleben in verschiedenen Berufsgruppen.", dv = "Stress", uv = "Beruf", lv = c("IT", "Lehramt", "Pflege", "Verwaltung"), m = 25, s = 6))

draw_aov <- function(i, strength = NULL) {
  s <- S_AOV[[(i - 1) %% length(S_AOV) + 1]]
  k <- length(s$lv); n <- sample(c(15, 20, 25, 30, 40), 1)
  d <- if (is.null(strength)) sample(c(0, .35, .6, .9), 1) else strength
  mu <- s$m + s$s * d * sample(seq(-1, 1, length.out = k))
  if (runif(1) < .35) { mu <- rep(s$m, k); mu[sample(k, 1)] <- s$m + sample(c(-1, 1), 1) * s$s * 1.5 * d }
  df <- data.frame(factor(rep(s$lv, each = n), levels = s$lv), round(rnorm(n * k, rep(mu, each = n), s$s), if (s$s > 20) 0 else 1))
  names(df) <- c(s$uv, s$dv)
  f <- as.formula(paste(s$dv, "~", s$uv))
  list(s = s, k = k, n = n, N = n * k, df = df, f = f, m = eval(bquote(lm(.(f), data = df))))
}
base_info <- function(x) {
  means <- tapply(x$df[[x$s$dv]], x$df[[x$s$uv]], mean)
  list(text = x$s$text, dv = x$s$dv, uv = x$s$uv, levels = x$s$lv, k = x$k, n = x$n, N = x$N, means = unname(round(means, 2)))
}

set.seed(20261204)
# 1) anova(lm()) ---------------------------------------------------------------
v <- list()
while (length(v) < POOL_SIZE) {
  x <- draw_aov(length(v) + 1); a <- anova(x$m); p <- a[1, 5]
  if (!clear_p(p) || a[1, 4] < .2) next
  out <- cap(sprintf("anova(lm(%s ~ %s, data = df))", x$s$dv, x$s$uv), a)
  v[[length(v) + 1]] <- c(base_info(x), list(output = out, df1 = a[1, 1], df2 = a[2, 1], ss1 = a[1, 2], ss2 = a[2, 2],
                                            ms1 = a[1, 3], ms2 = a[2, 3], F = a[1, 4], p = p))
}
save_pool("anova", v)

# 2) Tukey-Post-hoc (emmeans) --------------------------------------------------
v <- list()
while (length(v) < POOL_SIZE) {
  x <- draw_aov(length(v) + 1, sample(c(.5, .7, .9), 1)); pa <- anova(x$m)[1, 5]
  if (pa > .04) next
  em <- emmeans(x$m, as.formula(paste("pairwise ~", x$s$uv)), adjust = "tukey"); ct <- summary(em$contrasts)
  if (!clear_p(ct$p.value) || !any(ct$p.value < .05)) next
  pr <- combn(x$s$lv, 2)
  out <- cap(sprintf("emmeans(model, pairwise ~ %s, adjust = \"tukey\")$contrasts", x$s$uv), em$contrasts)
  v[[length(v) + 1]] <- c(base_info(x), list(output = out, a = pr[1, ], b = pr[2, ], est = ct$estimate, pv = ct$p.value))
}
save_pool("tukey", v)

# 3) Voraussetzungen: Levene + Shapiro-Wilk je Gruppe --------------------------
v <- list(); want <- 0
while (length(v) < POOL_SIZE) {
  x <- draw_aov(length(v) + 1); want <- (length(v) %/% length(S_AOV)) %% 4   # unabhängig vom Thema – 0: beides ok, 1: Levene verletzt, 2: NV verletzt, 3: beides verletzt
  y <- x$df[[x$s$dv]]; g <- x$df[[x$s$uv]]
  if (want %in% c(1, 3)) { i <- g == sample(x$s$lv, 1); y[i] <- mean(y[i]) + (y[i] - mean(y[i])) * 2.6 }
  if (want %in% c(2, 3)) { i <- g == sample(x$s$lv, 1); y[i] <- mean(y[i]) + x$s$s * (rexp(sum(i))^1.3 - 1) }
  x$df[[x$s$dv]] <- round(y, if (x$s$s > 20) 0 else 1)
  lev <- eval(bquote(car::leveneTest(.(x$f), data = x$df, center = "mean")))
  sh <- tapply(x$df[[x$s$dv]], g, function(z) shapiro.test(z)$p.value); pl <- lev[1, 3]
  ok <- clear_p(c(pl, sh)) && ((pl < .05) == (want %in% c(1, 3))) && (any(sh < .05) == (want %in% c(2, 3)))
  if (!ok) next
  sho <- eval(bquote(by(x$df[[.(x$s$dv)]], x$df[[.(x$s$uv)]], shapiro.test)))
  shtxt <- capture.output(print(sho))
  shtxt <- gsub("x$df[[\"" , "df$", gsub("\"]]", "", shtxt, fixed = TRUE), fixed = TRUE)
  shtxt <- sub("^data:.*", paste0("data:  dd[x, ]"), shtxt)
  shtxt <- shtxt[nzchar(shtxt) | c(TRUE, head(nzchar(shtxt), -1))]
  out1 <- cap(sprintf("car::leveneTest(%s ~ %s, data = df, center = \"mean\")", x$s$dv, x$s$uv), lev)
  v[[length(v) + 1]] <- c(base_info(x), list(output = out1, shapiro = paste(c(sprintf("> by(df$%s, df$%s, shapiro.test)", x$s$dv, x$s$uv), shtxt), collapse = "\n"),
                                            levene = pl, sh = unname(sh)))
}
save_pool("voraussetzungen", v)

# 4) summary(lm()) einfache Regression -----------------------------------------
S_REG <- list(
  list(text = "Sagt die Lernzeit (Stunden) die Klausurpunkte vorher?", y = "Punkte", x = "Lernzeit", xl = "Lernzeit (Stunden)", yl = "Klausurpunkte", mx = 20, sx = 6, a = 30, b = 1.2, e = 10),
  list(text = "Sagt das Stresserleben (Punkte) die Schlafdauer (Minuten) vorher?", y = "Schlaf", x = "Stress", xl = "Stresserleben (Punkte)", yl = "Schlafdauer (Minuten)", mx = 25, sx = 6, a = 500, b = -3, e = 35),
  list(text = "Sagt die soziale Unterstützung (Punkte) die Depressivität (BDI-II) vorher?", y = "BDI", x = "Support", xl = "soziale Unterstützung (Punkte)", yl = "Depressivität (BDI-II)", mx = 30, sx = 7, a = 35, b = -.5, e = 6),
  list(text = "Sagt die Empathie der Therapeut:innen (Punkte) den Therapieerfolg (Punkte) vorher?", y = "Erfolg", x = "Empathie", xl = "Empathie (Punkte)", yl = "Therapieerfolg (Punkte)", mx = 50, sx = 10, a = 20, b = .6, e = 12),
  list(text = "Sagt die tägliche Bildschirmzeit (Stunden) die Aufmerksamkeitsleistung (Punkte) vorher?", y = "Aufmerks", x = "Bildschirm", xl = "Bildschirmzeit (Stunden)", yl = "Aufmerksamkeitsleistung (Punkte)", mx = 5, sx = 1.8, a = 80, b = -3, e = 10),
  list(text = "Sagt die Anzahl der Therapiesitzungen die Symptomverbesserung (Punkte) vorher?", y = "Besserung", x = "Sitzungen", xl = "Anzahl Therapiesitzungen", yl = "Symptomverbesserung (Punkte)", mx = 15, sx = 5, a = 4, b = .7, e = 6),
  list(text = "Sagt die wöchentliche Sportzeit (Stunden) das Wohlbefinden (Punkte) vorher?", y = "Wohl", x = "Sport", xl = "Sportzeit (Stunden)", yl = "Wohlbefinden (Punkte)", mx = 4, sx = 1.5, a = 45, b = 3, e = 9))
v <- list()
while (length(v) < POOL_SIZE) {
  s <- S_REG[[length(v) %% length(S_REG) + 1]]; N <- sample(c(25, 30, 40, 50, 60, 80), 1)
  X <- pmax(0, round(rnorm(N, s$mx, s$sx))); b <- s$b * sample(c(0, .6, 1, 1.5), 1)
  df <- data.frame(y = round(s$a + b * X + rnorm(N, 0, s$e)), x = X); names(df) <- c(s$y, s$x)
  m <- eval(bquote(lm(.(as.formula(paste(s$y, "~", s$x))), data = df))); sm <- summary(m); co <- sm$coefficients
  if (!clear_p(co[2, 4]) || abs(co[2, 1]) < .05) next
  out <- cap("summary(model)", sm)
  v[[length(v) + 1]] <- list(text = s$text, y = s$y, x = s$x, xl = s$xl, yl = s$yl, N = N, output = out,
    a = co[1, 1], b = co[2, 1], seb = co[2, 2], t = co[2, 3], p = co[2, 4], r2 = sm$r.squared, df = m$df.residual,
    F = unname(sm$fstatistic[1]), xmin = min(X), xmax = max(X))
}
save_pool("regression", v)
