# Erzeugt Variantenpools mit echten R-Outputs für Output-Interpretationsaufgaben.
# Aufruf (im Projektordner):  Rscript tools/generate_pools.R
# Ergebnis: data/qm1/pools/*.json  (je Aufgabe ein Pool; Auswahl im Browser über poolIndex(code, task_id, Runde))
#
# Regel für Stichprobengrößen: Muss von Hand ausgezählt werden (Urliste/Tabelle), gilt N <= 20.
# Größere N nur, wenn R die Häufigkeiten ausgibt und nichts per Hand gezählt wird (wie hier).

library(jsonlite)
options(width = 60)  # schmaler Output, passt auch auf kleine Bildschirme

out_dir <- file.path("data", "qm1", "pools")
dir.create(out_dir, recursive = TRUE, showWarnings = FALSE)

capture <- function(expr_text, env) {
  # gibt den Output so aus, wie er in der R-Konsole erscheint (inkl. Prompt-Zeile)
  res <- capture.output(print(eval(parse(text = expr_text), envir = env)))
  paste(c(paste(">", expr_text), res), collapse = "\n")
}

# ---------------------------------------------------------------------------
# QM I, Einheit 1: Häufigkeitstabelle Leitlinienverfahren (vgl. Folien, Aufgabe 4)
# ---------------------------------------------------------------------------
set.seed(20261127)
POOL_SIZE <- 200  # groß genug für neue Varianten nach „Lösung anzeigen“ und Übungsrunden
levels_v <- c("Psychoanalyse", "Verhaltenstherapie", "Tiefenpsychologisch", "Systemisch")
pool <- list()
while (length(pool) < POOL_SIZE) {
  N <- sample(25:60, 1)
  p <- as.numeric(rgamma(4, shape = 2))
  verfahren <- factor(sample(levels_v, N, replace = TRUE, prob = p), levels = levels_v)
  tab <- table(verfahren)
  # eindeutiger Modalwert, jede Kategorie mind. einmal besetzt
  if (any(tab == 0) || sum(tab == max(tab)) > 1) next
  env <- new.env()
  assign("verfahren", verfahren, envir = env)
  output <- paste(
    capture("table(verfahren)", env),
    capture("round(prop.table(table(verfahren)) * 100, 2)", env),
    sep = "\n"
  )
  pct <- round(prop.table(tab) * 100, 2)
  pool[[length(pool) + 1]] <- list(
    N = N,
    levels = levels_v,
    counts = as.list(setNames(as.integer(tab), levels_v)),
    percent = as.list(setNames(as.numeric(pct), levels_v)),
    mode = levels_v[which.max(tab)],
    output = output
  )
}
write_json(
  list(task_id = "qm1.e01.output_haeufigkeit", generated = format(Sys.Date()),
       r_version = R.version.string, variants = pool),
  file.path(out_dir, "e01_haeufigkeit_verfahren.json"),
  auto_unbox = TRUE, pretty = TRUE, digits = NA
)
cat("Pool geschrieben:", length(pool), "Varianten\n")
