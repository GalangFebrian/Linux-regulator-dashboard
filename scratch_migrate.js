const { Project, SyntaxKind } = require("ts-morph");
const fs = require("fs");

const project = new Project();
project.addSourceFilesAtPaths(["lib/**/*.ts", "app/**/*.ts", "app/**/*.tsx"]);

const sourceFiles = project.getSourceFiles();

sourceFiles.forEach(sourceFile => {
  let changed = false;

  // Remove import sql from "mssql"
  const imports = sourceFile.getImportDeclarations();
  imports.forEach(imp => {
    if (imp.getModuleSpecifierValue() === "mssql") {
      imp.remove();
      changed = true;
    }
  });

  let text = sourceFile.getFullText();
  let originalText = text;

  // simple query
  text = text.replace(/pool\.request\(\)\.query\(/g, "pool.query(");
  text = text.replace(/\.recordset/g, ".rows");

  text = text.replace(/SELECT\s+TOP\s+1\s+([^F]+)FROM\s+([a-zA-Z0-9_]+)/gi, "SELECT $1 FROM $2 LIMIT 1");
  text = text.replace(/select\s+top\s+1\s+([^F]+)from\s+([a-zA-Z0-9_]+)/gi, "SELECT $1 FROM $2 LIMIT 1");
  text = text.replace(/EOMONTH\(DATEADD\(m,-1,DateNow\)\)/gi, "(DATE_TRUNC('month', DateNow))::date - 1");
  text = text.replace(/CONVERT\(varchar\(10\),\s*(.*?),\s*120\)/gi, "TO_CHAR($1, 'YYYY-MM-DD')");
  text = text.replace(/FORMAT\((.*?),\s*'yyyy-MM-dd'\)/gi, "TO_CHAR($1, 'YYYY-MM-DD')");
  text = text.replace(/sql\.Date/g, "'' /* sql.Date */");
  text = text.replace(/sql\.VarChar/g, "'' /* sql.VarChar */");

  // Handle .input().input().query()
  // Since we want to use PostgreSQL parameterized queries: pool.query(queryStr, [val1, val2])
  // And replace @param with $1, $2 in query strings.
  // Given the complexity of AST rewriting, a custom parser for the text is more effective here for a 1-off migration.
  
  // A naive approach: replace .input("name", val) with a comment and keep a record, but we can't easily do it.
  // We'll write a simple tokenizer or just let the developer do the parameterized queries if there are only a few.
  // Wait, there are ~45 .input calls. This means we have around 10-15 queries to fix manually if we don't automate it perfectly.
  // Let's automate as much as possible.
  
  if (text !== originalText) {
    sourceFile.replaceWithText(text);
    changed = true;
  }
  
  if (changed) {
    sourceFile.saveSync();
    console.log(`Saved ${sourceFile.getFilePath()}`);
  }
});
