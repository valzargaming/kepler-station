export * from 'tgui-core/string';

export const multiline = (
  strings: TemplateStringsArray | string[],
  ...values: any[]
): string => {
  let result = '';
  for (let i = 0; i < strings.length; i++) {
    result += strings[i];
    if (i < values.length) {
      result += values[i];
    }
  }
  const lines = result.split('\n');
  while (lines.length > 0 && lines[0].trim() === '') {
    lines.shift();
  }
  while (lines.length > 0 && lines[lines.length - 1].trim() === '') {
    lines.pop();
  }
  let minIndent = Infinity;
  for (const line of lines) {
    if (line.trim() === '') {
      continue;
    }
    const match = line.match(/^(\s*)/);
    if (match && match[1].length < minIndent) {
      minIndent = match[1].length;
    }
  }
  if (minIndent === Infinity) {
    minIndent = 0;
  }
  return lines.map((line) => line.slice(minIndent)).join('\n');
};
