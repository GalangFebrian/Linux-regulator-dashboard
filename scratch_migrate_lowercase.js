const { Project, SyntaxKind } = require("ts-morph");
const fs = require("fs");

const project = new Project();
project.addSourceFilesAtPaths(["lib/**/*.ts", "app/**/*.ts", "app/**/*.tsx"]);

const sourceFiles = project.getSourceFiles();

function processSqlString(sql) {
  // 1. ISNULL -> COALESCE
  sql = sql.replace(/ISNULL\(/gi, "COALESCE(");
  // 2. LEN -> LENGTH
  sql = sql.replace(/LEN\(/gi, "LENGTH(");
  // 3. CHARINDEX('-', col) -> STRPOS(col, '-')
  sql = sql.replace(/CHARINDEX\(([^,]+),\s*([^)]+)\)/gi, "STRPOS($2, $1)");
  // 4. Convert(numeric(18,2), ...) -> CAST(... AS numeric(18,2))
  sql = sql.replace(/Convert\s*\(\s*numeric\s*\(\s*18\s*,\s*2\s*\)\s*,([^)]+)\)/gi, "CAST($1 AS numeric(18,2))");
  // 5. Remove brackets [name] -> name
  sql = sql.replace(/\[([a-zA-Z0-9_]+)\]/g, "$1");

  // To lowercase the entire SQL but preserve @params and 'string literals':
  // We can tokenize the string.
  // A simple regex approach: match '...' or @Param or "..." or anything else.
  // If it's anything else, we lowercase it.
  
  const tokenRegex = /'[^']*'|@[a-zA-Z0-9_]+|"[^"]*"|\$\{[^}]+\}|[A-Za-z_][A-Za-z0-9_]*/g;
  
  sql = sql.replace(tokenRegex, (match) => {
    if (match.startsWith("'") || match.startsWith('"') || match.startsWith('@') || match.startsWith('${')) {
      return match; // preserve
    }
    return match.toLowerCase(); // lowercase SQL keywords, table names, column names
  });

  return sql;
}

sourceFiles.forEach(sourceFile => {
  let changed = false;

  // Process NoSubstitutionTemplateLiteral
  sourceFile.getDescendantsOfKind(SyntaxKind.NoSubstitutionTemplateLiteral).forEach(node => {
    const text = node.getLiteralText();
    if (/select\s|insert\s|update\s|delete\s|from\s|where\s|join\s/i.test(text)) {
      const newText = processSqlString(text);
      if (text !== newText) {
        node.replaceWithText("`" + newText + "`");
        changed = true;
      }
    }
  });

  // Process TemplateExpression (Template literals with variables)
  sourceFile.getDescendantsOfKind(SyntaxKind.TemplateExpression).forEach(node => {
    const text = node.getFullText();
    // Instead of replacing the literal text which is hard for expressions, we can just replace the whole text
    if (/select\s|insert\s|update\s|delete\s|from\s|where\s|join\s/i.test(text)) {
      const newText = processSqlString(text);
      if (text !== newText) {
        node.replaceWithText(newText);
        changed = true;
      }
    }
  });

  // Process StringLiteral
  sourceFile.getDescendantsOfKind(SyntaxKind.StringLiteral).forEach(node => {
    const text = node.getLiteralText();
    if (/select\s|insert\s|update\s|delete\s|from\s|where\s|join\s/i.test(text)) {
      const newText = processSqlString(text);
      if (text !== newText) {
        // Need to escape quotes inside
        const escaped = newText.replace(/"/g, '\\"');
        node.replaceWithText('"' + escaped + '"');
        changed = true;
      }
    }
  });

  if (changed) {
    sourceFile.saveSync();
    console.log(`Saved ${sourceFile.getFilePath()}`);
  }
});
