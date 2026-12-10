import { CODE_LANGUAGE_OPTIONS, CodeLanguageOption } from '../types/portfolio';
import { escapeHtml } from './helpers';

export function getCodeLanguageLabel(lang?: CodeLanguageOption | string): string {
  const found = CODE_LANGUAGE_OPTIONS.find((o) => o.id === lang);
  return found ? found.label : lang || 'Codice';
}

const TOKEN_REGEX =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*|`(?:\\[\s\S]|[^`])*`|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\b(?:const|let|var|function|return|if|else|for|while|switch|case|break|continue|throw|try|catch|finally|new|async|await|class|extends|import|export|from|default|typeof|instanceof|in|of|true|false|null|undefined|def|elif|pass|None|True|False|SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|JOIN|ORDER|BY|GROUP|AS|AND|OR|NOT)\b|\b(?:CalendarApp|SpreadsheetApp|DocumentApp|DriveApp|GmailApp|MailApp|FormApp|SlidesApp|Utilities|Logger|PropertiesService|ScriptApp|UrlFetchApp|HtmlService|ContentService|Date|Math|JSON|Object|Array|String|Number|Boolean|Promise|Error|console)\b|\b\d+(?:\.\d+)?\b)/g;

/**
 * Lightweight, 100% XSS-safe syntax highlighter returning escaped HTML with token spans.
 * Safe for plain text / prompts (skips token coloring when language is 'text' or 'prompt').
 */
export function highlightCodeToHtml(
  rawCode: string,
  language?: CodeLanguageOption | string
): string {
  const code = String(rawCode || '');
  if (!code) return '';
  if (language === 'text' || language === 'prompt') {
    return escapeHtml(code);
  }

  let out = '';
  let lastIndex = 0;
  TOKEN_REGEX.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = TOKEN_REGEX.exec(code)) !== null) {
    if (match.index > lastIndex) {
      out += escapeHtml(code.slice(lastIndex, match.index));
    }
    const tok = match[0];
    let cls = '';
    if (tok.startsWith('//') || tok.startsWith('/*') || (tok.startsWith('#') && language === 'python')) {
      cls = 'tok-comment';
    } else if (tok.startsWith("'") || tok.startsWith('"') || tok.startsWith('`')) {
      cls = 'tok-string';
    } else if (/^\d/.test(tok)) {
      cls = 'tok-number';
    } else if (
      /^(CalendarApp|SpreadsheetApp|DocumentApp|DriveApp|GmailApp|MailApp|FormApp|SlidesApp|Utilities|Logger|PropertiesService|ScriptApp|UrlFetchApp|HtmlService|ContentService|Date|Math|JSON|Object|Array|String|Number|Boolean|Promise|Error|console)$/.test(
        tok
      )
    ) {
      cls = 'tok-builtin';
    } else if (!tok.startsWith('#')) {
      cls = 'tok-keyword';
    }

    if (cls) {
      out += `<span class="${cls}">${escapeHtml(tok)}</span>`;
    } else {
      out += escapeHtml(tok);
    }
    lastIndex = match.index + tok.length;
  }

  if (lastIndex < code.length) {
    out += escapeHtml(code.slice(lastIndex));
  }
  return out;
}
