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

# ==============================================================================
# Einheiten 4–12
# ==============================================================================
suppressPackageStartupMessages(library(afex))
make <- function(name, fn) {                              # fn(i) liefert eine Variante oder NULL (verworfen)
  v <- list(); tries <- 0
  while (length(v) < POOL_SIZE) {
    tries <- tries + 1; if (tries > 60000) stop("zu viele Versuche: ", name)
    x <- suppressWarnings(suppressMessages(fn(length(v)))); if (!is.null(x)) v[[length(v) + 1]] <- x
  }
  save_pool(name, v)
}
pick <- function(L, i) L[[i %% length(L) + 1]]
lmf  <- function(f, df) eval(bquote(lm(.(as.formula(f)), data = df)))
dfn  <- function(...) { l <- list(...); df <- data.frame(l[[1]]); df }

# 5) Regression mit dichotomem Prädiktor (Dummy-Kodierung) ----------------------
S_DUM <- list(
  list(text = "Unterscheidet sich die Sorgenneigung zwischen zwei Gruppen?", y = "Sorgen", g = "Gruppe", lv = c("gesund", "GAS"), yl = "Sorgen", m = 30, s = 7),
  list(text = "Unterscheidet sich die Depressivität (BDI-II) zwischen Warteliste und Therapie?", y = "BDI", g = "Gruppe", lv = c("Warteliste", "Therapie"), yl = "Depressivität", m = 24, s = 7),
  list(text = "Unterscheidet sich die Gedächtnisleistung mit und ohne Training?", y = "Woerter", g = "Training", lv = c("nein", "ja"), yl = "Gedächtnisleistung", m = 14, s = 3),
  list(text = "Unterscheidet sich die Prüfungsangst zwischen Erst- und Zweitversuch?", y = "Angst", g = "Versuch", lv = c("erster", "zweiter"), yl = "Prüfungsangst", m = 28, s = 6),
  list(text = "Unterscheidet sich die Schlafdauer (Minuten) mit und ohne Schichtarbeit?", y = "Schlaf", g = "Schicht", lv = c("nein", "ja"), yl = "Schlafdauer", m = 430, s = 40))
make("dummy", function(i) {
  s <- pick(S_DUM, i); n <- sample(c(20, 25, 30, 40), 1); d <- sample(c(0, .7, 1, 1.3), 1) * sample(c(-1, 1), 1)
  df <- setNames(data.frame(round(rnorm(2 * n, s$m + rep(c(0, d * s$s), each = n), s$s), 1), factor(rep(s$lv, each = n), levels = s$lv)), c(s$y, s$g))
  m <- lmf(paste(s$y, "~", s$g), df); co <- summary(m)$coefficients; if (!clear_p(co[2, 4]) || abs(co[2, 1]) < .05) return(NULL)
  list(text = s$text, y = s$y, yl = s$yl, g = s$g, lv = s$lv, N = 2 * n, output = cap("summary(model)", summary(m)),
       a = co[1, 1], b = co[2, 1], t = co[2, 3], p = co[2, 4], df = m$df.residual, r2 = summary(m)$r.squared)
})

# 6) Konfidenzintervall der Steigung --------------------------------------------
make("konfint", function(i) {
  s <- pick(S_REG, i); N <- sample(c(30, 40, 60, 80), 1); X <- pmax(0, round(rnorm(N, s$mx, s$sx))); b <- s$b * sample(c(0, .6, 1, 1.5), 1)
  df <- setNames(data.frame(round(s$a + b * X + rnorm(N, 0, s$e)), X), c(s$y, s$x)); m <- lmf(paste(s$y, "~", s$x), df)
  ci <- confint(m); p <- summary(m)$coefficients[2, 4]; if (!clear_p(p) || min(abs(ci[2, ])) < .02) return(NULL)
  list(text = s$text, x = s$x, y = s$y, xl = s$xl, yl = s$yl, N = N, output = cap("confint(model)", ci), lo = ci[2, 1], hi = ci[2, 2], b = unname(coef(m)[2]), p = p)
})

# 7) Zweifaktorielle ANOVA ------------------------------------------------------
S_2 <- list(
  list(text = "Untersucht wird die Symptomverbesserung in Abhängigkeit von Medikament und Dosis.", dv = "Besserung", A = "Medikament", a = c("Placebo", "Verum"), B = "Dosis", b = c("niedrig", "hoch"), m = 22, s = 5),
  list(text = "Untersucht wird die Testleistung in Abhängigkeit von Lernstrategie und Motivation.", dv = "Leistung", A = "Strategie", a = c("A", "B"), B = "Motivation", b = c("niedrig", "hoch"), m = 60, s = 9),
  list(text = "Untersucht wird die Reaktionszeit in Abhängigkeit von Schlafentzug und Koffein.", dv = "Reaktion", A = "Schlaf", a = c("normal", "entzug"), B = "Koffein", b = c("nein", "ja"), m = 380, s = 40),
  list(text = "Untersucht wird das Stresserleben in Abhängigkeit von Geschlecht und Arbeitsmodell.", dv = "Stress", A = "Geschlecht", a = c("m", "w"), B = "Modell", b = c("Buero", "Hybrid", "Remote"), m = 25, s = 6),
  list(text = "Untersucht wird die Depressivität in Abhängigkeit von Therapieform und Setting.", dv = "BDI", A = "Therapie", a = c("KVT", "IPT"), B = "Setting", b = c("ambulant", "tagesklin", "station"), m = 20, s = 6),
  list(text = "Untersucht wird die Gedächtnisleistung in Abhängigkeit von Musik und Altersgruppe.", dv = "Woerter", A = "Musik", a = c("ohne", "mit"), B = "Alter", b = c("jung", "mittel", "alt"), m = 14, s = 3))
make("anova2", function(i) {
  s <- pick(S_2, i); p <- length(s$a); q <- length(s$b); n <- sample(c(10, 15, 20, 25), 1)
  on <- rbinom(3, 1, .6); ea <- on[1] * .55; eb <- on[2] * .55; ei <- on[3] * .5
  g <- expand.grid(r = 1:n, a = 1:p, b = 1:q); za <- c(-1, 1)[g$a]; zb <- seq(-1, 1, length.out = q)[g$b]
  y <- s$m + s$s * (ea * za * sample(c(-1, 1), 1) + eb * zb * sample(c(-1, 1), 1) + ei * za * zb) + rnorm(nrow(g), 0, s$s)
  df <- setNames(data.frame(round(y, if (s$s > 20) 0 else 1), factor(s$a[g$a], s$a), factor(s$b[g$b], s$b)), c(s$dv, s$A, s$B))
  m <- lmf(sprintf("%s ~ %s * %s", s$dv, s$A, s$B), df); a <- anova(m); if (!clear_p(a[1:3, 5])) return(NULL)
  list(text = s$text, dv = s$dv, A = s$A, B = s$B, a = s$a, b = s$b, n = n, N = n * p * q,
       output = cap(sprintf("anova(lm(%s ~ %s * %s, data = df))", s$dv, s$A, s$B), a),
       df = a[1:3, 1], dfr = a[4, 1], F = a[1:3, 4], pv = a[1:3, 5], ms = a[1:4, 3])
})

# 8)–10) Multiple Regression, Modellvergleich, Multikollinearität ---------------
S_M <- list(
  list(text = "Vorhergesagt wird die Aggression von Kindern.", y = "Aggression", yl = "Aggression", x = c("TV", "Emotionsreg", "Ausgrenzung"), xl = c("TV-Konsum (Stunden)", "Emotionsregulation (Punkte)", "Ausgrenzungserfahrung (Punkte)"), m = c(4, 50, 40), s = c(1.5, 12, 12), b = c(2, -.5, .3), a = 60, e = 9),
  list(text = "Vorhergesagt wird die Depressivität (BDI-II).", y = "BDI", yl = "Depressivität", x = c("Stress", "Support", "Schlafqual"), xl = c("Stresserleben (Punkte)", "soziale Unterstützung (Punkte)", "Schlafqualität (Punkte)"), m = c(25, 30, 12), s = c(6, 7, 4), b = c(.5, -.4, -.6), a = 25, e = 6),
  list(text = "Vorhergesagt werden die Klausurpunkte in Statistik.", y = "Punkte", yl = "Klausurpunkte", x = c("Lernzeit", "Pruefangst", "Motivation"), xl = c("Lernzeit (Stunden)", "Prüfungsangst (Punkte)", "Motivation (Punkte)"), m = c(20, 28, 30), s = c(6, 6, 6), b = c(1, -.6, .5), a = 35, e = 9),
  list(text = "Vorhergesagt wird der Therapieerfolg.", y = "Erfolg", yl = "Therapieerfolg", x = c("Empathie", "Sitzungen", "Offenheit"), xl = c("Empathie der Therapeut:in (Punkte)", "Anzahl Sitzungen", "Offenheit der Patient:in (Punkte)"), m = c(50, 15, 30), s = c(10, 5, 7), b = c(.5, .9, .4), a = 10, e = 9),
  list(text = "Vorhergesagt wird das Wohlbefinden im Beruf.", y = "Wohl", yl = "Wohlbefinden", x = c("Autonomie", "Zeitdruck", "Kollegium"), xl = c("Autonomie (Punkte)", "Zeitdruck (Punkte)", "Verhältnis zum Kollegium (Punkte)"), m = c(30, 25, 32), s = c(7, 6, 6), b = c(.5, -.6, .4), a = 40, e = 8))
draw_m <- function(i, k, rho = 0) {
  s <- pick(S_M, i); N <- sample(c(40, 50, 60, 80, 100), 1); Z <- matrix(rnorm(N * 3), N); Z[, 2] <- rho * Z[, 1] + sqrt(1 - rho^2) * Z[, 2]
  X <- sapply(1:3, function(j) round(s$m[j] + s$s[j] * Z[, j], if (s$s[j] < 3) 1 else 0)); b <- s$b * sample(c(0, 1, 1.4), 3, TRUE)
  list(s = s, N = N, df = setNames(data.frame(round(s$a + X %*% b + rnorm(N, 0, s$e)), X), c(s$y, s$x)))
}
make("multreg", function(i) {
  d <- draw_m(i); s <- d$s; m <- lmf(sprintf("%s ~ %s + %s", s$y, s$x[1], s$x[2]), d$df); sm <- summary(m); co <- sm$coefficients
  pF <- pf(sm$fstatistic[1], 2, m$df.residual, lower.tail = FALSE); if (!clear_p(c(co[2:3, 4], pF)) || min(abs(co[2:3, 1])) < .02) return(NULL)
  list(text = s$text, y = s$y, yl = s$yl, x = s$x[1:2], xl = s$xl[1:2], N = d$N, output = cap("summary(model)", sm), a = co[1, 1], b = unname(co[2:3, 1]),
       t = unname(co[2:3, 3]), p = unname(co[2:3, 4]), r2 = sm$r.squared, df = m$df.residual, F = unname(sm$fstatistic[1]), pF = unname(pF), m = round(colMeans(d$df)[2:3]))
})
make("modellvergleich", function(i) {
  d <- draw_m(i); s <- d$s; f1 <- sprintf("%s ~ %s + %s", s$y, s$x[1], s$x[2]); m1 <- lmf(f1, d$df); m2 <- lmf(paste(f1, "+", s$x[3]), d$df)
  a <- anova(m1, m2); if (!clear_p(a[2, 6])) return(NULL)
  list(text = s$text, yl = s$yl, x = s$x, xl = s$xl, N = d$N, output = cap("anova(model1, model2)", a), F = a[2, 5], p = a[2, 6], dfr = a[2, 1], r1 = summary(m1)$r.squared, r2 = summary(m2)$r.squared)
})
make("vif", function(i) {
  hoch <- i %/% length(S_M) %% 2 == 1; d <- draw_m(i, rho = if (hoch) runif(1, .955, .985) else runif(1, 0, .7)); s <- d$s
  v <- car::vif(lmf(sprintf("%s ~ %s", s$y, paste(s$x, collapse = " + ")), d$df)); if ((max(v) > 10) != hoch || (max(v) > 8.5 && max(v) < 11.5)) return(NULL)
  list(text = s$text, x = s$x, output = cap("car::vif(model)", v), vif = unname(v))
})

# 11)–13) Regressionsmodelle mit Interaktion ------------------------------------
S_DS <- list(
  list(text = "Vorhergesagt wird der Therapieerfolg aus Erfahrung der Therapeut:in und Konfrontationsbereitschaft.", y = "Erfolg", yl = "Therapieerfolg", g = "Erfahrung", lv = c("niedrig", "hoch"), x = "Konfront", xl = "Konfrontationsbereitschaft", m = 50, s = 12, a = 50, b = .4, e = 8),
  list(text = "Vorhergesagt wird die Depressivität aus Therapiegruppe und Schlafqualität.", y = "BDI", yl = "Depressivität", g = "Gruppe", lv = c("Warteliste", "Therapie"), x = "Schlafqual", xl = "Schlafqualität", m = 10, s = 3, a = 35, b = 1.2, e = 5),
  list(text = "Vorhergesagt werden die Klausurpunkte aus Lernform und Lernzeit.", y = "Punkte", yl = "Klausurpunkte", g = "Lernform", lv = c("allein", "Gruppe"), x = "Lernzeit", xl = "Lernzeit", m = 20, s = 6, a = 30, b = 1, e = 8),
  list(text = "Vorhergesagt wird das Stresserleben aus Arbeitsmodell und Überstunden.", y = "Stress", yl = "Stresserleben", g = "Modell", lv = c("Buero", "Remote"), x = "Ueberstd", xl = "Anzahl der Überstunden", m = 8, s = 3, a = 18, b = 1, e = 4))
make("inter_ds", function(i) {
  s <- pick(S_DS, i); N <- sample(c(60, 80, 100, 120), 1); g <- rep(0:1, length.out = N); x <- pmax(0, round(rnorm(N, s$m, s$s)))
  b1 <- s$b * sample(c(-1, 0, 1), 1); b3 <- s$b * sample(c(-2, -1.3, 0, 1.3, 2), 1)
  df <- setNames(data.frame(round(s$a + b1 * x + rnorm(1, 0, s$e) * g + b3 * g * x + rnorm(N, 0, s$e), 1), factor(s$lv[g + 1], s$lv), x), c(s$y, s$g, s$x))
  sm <- summary(m <- lmf(sprintf("%s ~ %s * %s", s$y, s$g, s$x), df)); co <- sm$coefficients
  if (!clear_p(co[3:4, 4]) || min(abs(co[3:4, 1])) < .02) return(NULL)
  list(text = s$text, y = s$y, yl = s$yl, g = s$g, lv = s$lv, x = s$x, xl = s$xl, N = N, output = cap("summary(model)", sm), b = unname(co[, 1]), t = unname(co[, 3]), p = unname(co[, 4]), df = m$df.residual, r2 = sm$r.squared)
})
make("inter_dd", function(i) {
  s <- pick(S_2[1:3], i); n <- sample(c(15, 20, 30), 1); g <- expand.grid(r = 1:n, a = 0:1, b = 0:1); e <- s$s * sample(c(-1.2, 0, 1.2), 3, TRUE)
  df <- setNames(data.frame(round(s$m + e[1] * g$a + e[2] * g$b + e[3] * g$a * g$b + rnorm(nrow(g), 0, s$s), 1), factor(s$a[g$a + 1], s$a), factor(s$b[g$b + 1], s$b)), c(s$dv, s$A, s$B))
  sm <- summary(m <- lmf(sprintf("%s ~ %s * %s", s$dv, s$A, s$B), df)); co <- sm$coefficients; if (!clear_p(co[2:4, 4])) return(NULL)
  list(text = s$text, dv = s$dv, A = s$A, B = s$B, a = s$a, b = s$b, N = 4 * n, output = cap("summary(model)", sm), co = unname(co[, 1]), p = unname(co[, 4]), df = m$df.residual)
})
S_SS <- list(
  list(text = "Vorhergesagt wird die Depressivität aus Kindheitstrauma und Resilienz (beide zentriert).", y = "BDI", yl = "Depressivität", x = c("Trauma_c", "Resilienz_c"), xl = c("Kindheitstrauma", "Resilienz"), a = 25, b = c(.5, -.5), w = -.05, e = 5),
  list(text = "Vorhergesagt wird der Therapieerfolg aus Empathie und Motivation (beide zentriert).", y = "Erfolg", yl = "Therapieerfolg", x = c("Empathie_c", "Motiv_c"), xl = c("Empathie", "Motivation"), a = 50, b = c(.6, .5), w = .05, e = 6),
  list(text = "Vorhergesagt wird die Schlafdauer (Minuten) aus Stress und Bildschirmzeit (beide zentriert).", y = "Schlaf", yl = "Schlafdauer", x = c("Stress_c", "Bildschirm_c"), xl = c("Stress", "Bildschirmzeit"), a = 430, b = c(-2, -2), w = -.2, e = 25))
make("inter_ss", function(i) {
  s <- pick(S_SS, i); N <- sample(c(100, 150, 200), 1); x1 <- round(rnorm(N, 0, 7)); x2 <- round(rnorm(N, 0, 7)); x1 <- x1 - round(mean(x1), 2); x2 <- x2 - round(mean(x2), 2)
  b <- s$b * sample(c(0, 1), 2, TRUE, c(.3, .7)); w <- s$w * sample(c(-1.5, 0, 1.5), 1)
  df <- setNames(data.frame(round(s$a + b[1] * x1 + b[2] * x2 + w * x1 * x2 + rnorm(N, 0, s$e), 1), x1, x2), c(s$y, s$x))
  sm <- summary(m <- lmf(sprintf("%s ~ %s * %s", s$y, s$x[1], s$x[2]), df)); co <- sm$coefficients; if (!clear_p(co[2:4, 4])) return(NULL)
  list(text = s$text, y = s$y, yl = s$yl, x = s$x, xl = s$xl, N = N, output = cap("summary(model)", sm), b = unname(co[, 1]), t = unname(co[, 3]), p = unname(co[, 4]), df = m$df.residual)
})

# 14)–16) Messwiederholung und Mixed Design -------------------------------------
S_RM <- list(
  list(text = "Paniksymptome werden während einer Expositionstherapie mehrfach gemessen.", dv = "Panik", m = 28, s = 5, dir = -1),
  list(text = "Die Gedächtnisleistung nach einem Schlaganfall wird während eines Trainings mehrfach gemessen.", dv = "Gedaechtnis", m = 18, s = 5, dir = 1),
  list(text = "Die Depressivität (BDI-II) wird im Verlauf einer stationären Therapie mehrfach gemessen.", dv = "BDI", m = 30, s = 6, dir = -1),
  list(text = "Das Wohlbefinden wird während eines Achtsamkeitskurses mehrfach gemessen.", dv = "Wohl", m = 40, s = 7, dir = 1),
  list(text = "Das Schmerzerleben wird während einer Schmerztherapie mehrfach gemessen.", dv = "Schmerz", m = 45, s = 8, dir = -1))
draw_rm <- function(s, n, k, eff, viol, grp = NULL, inter = 0, gd = 0) {
  P <- rnorm(n, 0, s$s); E <- matrix(rnorm(n * k, 0, s$s * .55), n); if (viol == 1) { E[, k] <- E[, k] * 2.8; E[, 2] <- .9 * E[, 1] + .25 * E[, 2] }   # stark verletzt (GG)
  if (viol == 2) E[, k] <- E[, k] * 1.75                                            # mäßig verletzt (HF)
  tr <- (0:(k - 1)) / (k - 1); g <- if (is.null(grp)) rep(0, n) else grp
  Y <- s$m + P + E + s$s * s$dir * (outer(rep(1, n), tr) * eff + outer(g, tr) * inter) + gd * s$s * g
  data.frame(id = factor(rep(1:n, k)), Zeit = factor(rep(paste0("t", 0:(k - 1)), each = n)), y = round(as.vector(Y)))
}
korr <- function(mau, eps) if (mau >= .05) "keine" else if (eps < .75) "GG" else "HF"
make("rm", function(i) {
  s <- pick(S_RM, i); k <- sample(3:4, 1); n <- sample(c(15, 20, 25, 30), 1); viol <- c(0, 1, 2, 0)[i %/% length(S_RM) %% 4 + 1]
  if (viol == 2) { n <- sample(c(25, 30, 35), 1); k <- 4 }
  d <- draw_rm(s, n, k, sample(c(0, .5, .9), 1), viol); names(d)[3] <- s$dv; m <- aov_ez("id", s$dv, d, within = "Zeit"); z <- summary(m)
  u <- z$univariate.tests[2, ]; mau <- z$sphericity.tests[1, 2]; pa <- z$pval.adjustments[1, ]
  if (!clear_p(c(mau, u[6], pa[2], pa[4])) || length(unique(c(u[6], pa[2], pa[4]) < .05)) > 1 || korr(mau, pa[[1]]) != c("keine", "GG", "HF")[viol + 1] || abs(pa[1] - .75) < .02) return(NULL)
  list(text = s$text, dv = s$dv, k = k, n = n, output = cap("summary(model)", z), F = u[[5]], df1 = u[[2]], df2 = u[[4]], ss = u[[1]], sse = u[[3]], p = u[[6]], mauchly = mau, eps = pa[[1]], pGG = pa[[2]], pHF = pa[[4]], korr = korr(mau, pa[[1]]))
})
make("rm_tukey", function(i) {
  s <- pick(S_RM, i); k <- sample(3:4, 1); n <- sample(c(15, 20, 25, 30), 1); d <- draw_rm(s, n, k, sample(c(.5, .8), 1), 0); names(d)[3] <- s$dv
  m <- aov_ez("id", s$dv, d, within = "Zeit"); if (m$anova_table[["Pr(>F)"]] > .04) return(NULL)
  em <- emmeans(m, pairwise ~ Zeit, adjust = "tukey"); ct <- summary(em$contrasts); if (!clear_p(ct$p.value)) return(NULL); lv <- levels(d$Zeit); pr <- combn(lv, 2)
  list(text = s$text, dv = s$dv, uv = "Zeit", levels = lv, k = k, n = n, unit = "Messzeitpunkten", output = cap("emmeans(model, pairwise ~ Zeit, adjust = \"tukey\")$contrasts", em$contrasts),
       a = pr[1, ], b = pr[2, ], est = ct$estimate, pv = ct$p.value)
})
GR <- list(c("TAU", "Neu"), c("Kontrolle", "Training"), c("Warteliste", "Therapie"))
make("mixed", function(i) {
  s <- pick(S_RM, i); k <- 3; n <- sample(c(15, 20, 25, 30), 1); lv <- pick(GR, i %/% length(S_RM)); viol <- c(0, 1, 2)[i %% 3 + 1]; if (viol == 2) n <- 30; g <- rep(0:1, each = n)
  d <- draw_rm(s, 2 * n, k, sample(c(0, .7), 1), viol, g, sample(c(0, 1.1), 1), sample(c(0, -.9, .9), 1)); d$Gruppe <- factor(lv[g[as.integer(d$id)] + 1], lv); names(d)[3] <- s$dv
  z <- summary(aov_ez("id", s$dv, d, within = "Zeit", between = "Gruppe")); u <- z$univariate.tests; mau <- z$sphericity.tests[1, 2]; pa <- z$pval.adjustments
  r <- c("Gruppe", "Zeit", "Gruppe:Zeit"); p <- u[r, 6]; if (!clear_p(c(p, mau, pa[, c(2, 4)])) || abs(pa[1, 1] - .75) < .02) return(NULL)
  if (korr(mau, pa[1, 1]) != c("keine", "GG", "HF")[viol + 1]) return(NULL)
  if (any((p[2:3] < .05) != (pa[, 2] < .05)) || any((p[2:3] < .05) != (pa[, 4] < .05))) return(NULL)
  list(text = sub("mehrfach gemessen", "in zwei Gruppen mehrfach gemessen", s$text), dv = s$dv, lv = lv, k = k, n = n, N = 2 * n, output = cap("summary(model)", z), F = unname(u[r, 5]), df1 = unname(u[r, 2]), df2 = unname(u[r, 4]), pv = unname(p), mauchly = mau, eps = pa[1, 1], korr = korr(mau, pa[1, 1]))
})

# 17)–18) χ²-Tests --------------------------------------------------------------
S_1D <- list(list(text = "In einer Klinik wird ausgezählt, wie viele Patient:innen welche Diagnose haben.", lv = c("Angst", "Depression", "Zwang")),
  list(text = "Ausgezählt wird, welche Therapieform bevorzugt wird.", lv = c("KVT", "PA", "ST", "TP")), list(text = "Ausgezählt wird, wie viele Personen einen Rückfall hatten.", lv = c("ja", "nein")),
  list(text = "Ausgezählt wird der Bindungsstil von Studierenden.", lv = c("aengstlich", "sicher", "vermeidend")))
make("chi1", function(i) {
  s <- pick(S_1D, i); k <- length(s$lv); N <- sample(c(60, 80, 100, 120, 150), 1); w <- if (runif(1) < .4) rep(1, k) else rgamma(k, 8)
  x <- factor(sample(s$lv, N, TRUE, w), s$lv); tab <- table(x); ct <- chisq.test(table(x)); if (!clear_p(ct$p.value) || any(tab < 5)) return(NULL)
  list(text = s$text, lv = s$lv, n = as.integer(tab), N = N, output = paste(cap("table(x)", tab), cap("chisq.test(table(x))", ct), sep = "\n"), x2 = unname(ct$statistic), df = unname(ct$parameter), p = ct$p.value)
})
S_2D <- list(list(text = "Hängen Behandlung und Therapieerfolg zusammen?", A = "Behandlung", a = c("Therapie", "Warteliste"), B = "Erfolg", b = c("ja", "nein")),
  list(text = "Hängen Bindungsstil und Therapieabbruch zusammen?", A = "Bindung", a = c("sicher", "unsicher"), B = "Abbruch", b = c("ja", "nein")),
  list(text = "Hängen Schlafqualität und Prüfungserfolg zusammen?", A = "Schlaf", a = c("gut", "mittel", "schlecht"), B = "Bestanden", b = c("ja", "nein")),
  list(text = "Hängen Therapieform und Verlauf zusammen?", A = "Therapie", a = c("IPT", "KVT", "TP"), B = "Verlauf", b = c("besser", "gleich", "schlechter")))
make("chi2", function(i) {
  s <- pick(S_2D, i); N <- sample(c(80, 100, 120, 160, 200), 1); d <- sample(c(0, 1), 1, prob = c(.4, .6)); g <- sample(length(s$a), N, TRUE); q <- length(s$b)
  P <- t(sapply(seq_along(s$a), function(j) { w <- rep(1, q); w[(j - 1) %% q + 1] <- 1 + d * runif(1, .6, 2); w })); y <- sapply(g, function(j) sample(q, 1, prob = P[j, ]))
  df <- data.frame(factor(s$a[g], s$a), factor(s$b[y], s$b)); tab <- table(df[[1]], df[[2]]); ct <- chisq.test(tab, correct = FALSE)
  if (!clear_p(ct$p.value) || any(ct$expected < 6)) return(NULL)
  list(text = s$text, A = s$A, B = s$B, a = s$a, b = s$b, N = N, tab = unname(apply(tab, 1, as.integer, simplify = FALSE)), output = paste(cap("tab", tab), cap("chisq.test(tab, correct = FALSE)", ct), sep = "\n"), x2 = unname(ct$statistic), df = unname(ct$parameter), p = ct$p.value)
})

# 19) Logistische Regression ----------------------------------------------------
S_G <- list(list(text = "Sagt die Empathie der Therapeut:in den Behandlungserfolg (0 = nein, 1 = ja) vorher?", y = "Erfolg", yl = "einen Behandlungserfolg", x = "Empathie", xl = "Empathie", m = 8, s = 2, b = .5),
  list(text = "Sagt das Stresserleben einen Rückfall (0 = nein, 1 = ja) vorher?", y = "Rueckfall", yl = "einen Rückfall", x = "Stress", xl = "Stresserleben", m = 12, s = 3, b = .3),
  list(text = "Sagt die Lernzeit das Bestehen der Klausur (0 = nein, 1 = ja) vorher?", y = "Bestanden", yl = "das Bestehen der Klausur", x = "Lernzeit", xl = "Lernzeit", m = 10, s = 3, b = .35),
  list(text = "Sagt die soziale Unterstützung einen Therapieabbruch (0 = nein, 1 = ja) vorher?", y = "Abbruch", yl = "einen Therapieabbruch", x = "Support", xl = "soziale Unterstützung", m = 10, s = 3, b = -.35))
make("glm", function(i) {
  s <- pick(S_G, i); N <- sample(c(80, 100, 120, 150), 1); x <- pmax(0, round(rnorm(N, s$m, s$s))); b <- s$b * sample(c(0, 1, 1.4), 1)
  df <- setNames(data.frame(rbinom(N, 1, plogis(b * (x - s$m))), x), c(s$y, s$x)); m <- eval(bquote(glm(.(as.formula(paste(s$y, "~", s$x))), data = df, family = "binomial")))
  co <- summary(m)$coefficients; ci <- exp(confint(m)); p <- co[2, 4]; sig1 <- ci[2, 1] > 1 || ci[2, 2] < 1
  if (!clear_p(p) || sig1 != (p < .05) || min(abs(ci[2, ] - 1)) < .01 || abs(co[2, 1]) < .03) return(NULL)
  list(text = s$text, y = s$y, yl = s$yl, x = s$x, xl = s$xl, N = N, output = cap("summary(model)", summary(m)), ci = cap("exp(confint(model))", ci), a = co[1, 1], b = co[2, 1], z = co[2, 3], p = p, lo = ci[2, 1], hi = ci[2, 2], m = s$m)
})

# 20) Nonparametrische Tests ----------------------------------------------------
S_U <- list(list(text = "Verglichen wird der mentale Schmerz von Personen mit Depression und mit Zwangsstörung.", y = "Schmerz", lv = c("Depression", "Zwang")), list(text = "Verglichen wird die Zufriedenheit (Rating) in zwei Kliniken.", y = "Rating", lv = c("KlinikA", "KlinikB")), list(text = "Verglichen wird die Grübelneigung mit und ohne Achtsamkeitstraining.", y = "Gruebeln", lv = c("mit", "ohne")))
S_W <- list(list(text = "Die Lebensqualität wird vor und nach einer Therapie erhoben."), list(text = "Das Schmerzempfinden wird vor und nach einer Übung erhoben."), list(text = "Die Stimmung wird vor und nach einem Spaziergang erhoben."))
make("nonparam", function(i) {
  art <- c("U", "W", "H")[i %% 3 + 1]; j <- i %/% 3; d <- sample(c(0, .9, 1.3), 1); sk <- function(n, m) round(m + rexp(n, .25) + rnorm(n, 0, 1), 1)
  if (art == "U") { s <- pick(S_U, j); n <- sample(12:30, 2); df <- setNames(data.frame(c(sk(n[1], 10), sk(n[2], 10 + 3 * d)), factor(rep(s$lv, n), s$lv)), c(s$y, "Gruppe"))
    w <- eval(bquote(wilcox.test(.(as.formula(paste(s$y, "~ Gruppe"))), data = df, correct = FALSE, exact = FALSE))); cmd <- sprintf("wilcox.test(%s ~ Gruppe, data = df, correct = FALSE)", s$y); k <- 2; N <- sum(n) }
  if (art == "W") { s <- pick(S_W, j); N <- sample(15:35, 1); df <- data.frame(prae = sk(N, 10)); df$post <- round(df$prae + rnorm(N, 1.5 * d, 2), 1)
    w <- wilcox.test(df$prae, df$post, correct = FALSE, exact = FALSE, paired = TRUE); cmd <- "wilcox.test(df$prae, df$post, correct = FALSE, paired = TRUE)"; w$data.name <- "df$prae and df$post"; k <- 2 }
  if (art == "H") { s <- pick(S_AOV, j); k <- length(s$lv); n <- sample(10:20, 1); N <- n * k; df <- setNames(data.frame(sk(N, 10 + 3 * d * rep(sample(0:(k - 1)), each = n)), factor(rep(s$lv, each = n), s$lv)), c(s$dv, s$uv))
    w <- eval(bquote(kruskal.test(.(as.formula(paste(s$dv, "~", s$uv))), data = df))); cmd <- sprintf("kruskal.test(%s ~ %s, data = df)", s$dv, s$uv) }
  if (!clear_p(w$p.value)) return(NULL)
  list(art = art, text = s$text, N = N, k = k, output = cap(cmd, w), p = w$p.value, stat = unname(w$statistic), df = if (art == "H") unname(w$parameter) else 0)
})
