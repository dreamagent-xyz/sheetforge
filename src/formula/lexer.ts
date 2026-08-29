import { Token, TokenType } from './ast';

export class Lexer {
  private input: string;
  private pos = 0;

  constructor(input: string) {
    // Strip leading '=' if present
    this.input = input.trim().startsWith('=') ? input.trim().substring(1) : input.trim();
  }

  public tokenize(): Token[] {
    const tokens: Token[] = [];

    while (this.pos < this.input.length) {
      this.skipWhitespace();
      if (this.pos >= this.input.length) break;

      const ch = this.input[this.pos];
      const startPos = this.pos;

      // 1. Strings enclosed in double quotes
      if (ch === '"') {
        tokens.push(this.readString());
        continue;
      }

      // 2. Numbers
      if (this.isDigit(ch) || (ch === '.' && this.isDigit(this.peek(1)))) {
        tokens.push(this.readNumber());
        continue;
      }

      // 3. Single-quoted sheet references e.g. 'Sheet Name'!A1 or 'Sheet Name'!A1:B10
      if (ch === "'") {
        tokens.push(this.readQuotedSheetReference());
        continue;
      }

      // 4. Comparison & Multi-character operators
      if (ch === '<') {
        if (this.peek(1) === '=') {
          this.pos += 2;
          tokens.push({ type: 'OPERATOR', value: '<=', pos: startPos });
          continue;
        }
        if (this.peek(1) === '>') {
          this.pos += 2;
          tokens.push({ type: 'OPERATOR', value: '<>', pos: startPos });
          continue;
        }
        this.pos++;
        tokens.push({ type: 'OPERATOR', value: '<', pos: startPos });
        continue;
      }
      if (ch === '>') {
        if (this.peek(1) === '=') {
          this.pos += 2;
          tokens.push({ type: 'OPERATOR', value: '>=', pos: startPos });
          continue;
        }
        this.pos++;
        tokens.push({ type: 'OPERATOR', value: '>', pos: startPos });
        continue;
      }
      if (ch === '=') {
        this.pos++;
        tokens.push({ type: 'OPERATOR', value: '=', pos: startPos });
        continue;
      }

      // 5. Single char punctuation & operators
      if ('+-*/^&'.includes(ch)) {
        this.pos++;
        tokens.push({ type: 'OPERATOR', value: ch, pos: startPos });
        continue;
      }
      if (ch === '(') {
        this.pos++;
        tokens.push({ type: 'LPAREN', value: '(', pos: startPos });
        continue;
      }
      if (ch === ')') {
        this.pos++;
        tokens.push({ type: 'RPAREN', value: ')', pos: startPos });
        continue;
      }
      if (ch === ',') {
        this.pos++;
        tokens.push({ type: 'COMMA', value: ',', pos: startPos });
        continue;
      }
      if (ch === ':') {
        this.pos++;
        tokens.push({ type: 'COLON', value: ':', pos: startPos });
        continue;
      }

      // 6. Identifiers, cell references, sheet-qualified references, boolean literals
      if (this.isAlpha(ch) || ch === '$' || ch === '_') {
        tokens.push(this.readIdentifierOrRef());
        continue;
      }

      // Unknown character, skip to prevent infinite loop
      this.pos++;
    }

    tokens.push({ type: 'EOF', value: '', pos: this.pos });
    return tokens;
  }

  private skipWhitespace() {
    while (this.pos < this.input.length && /\s/.test(this.input[this.pos])) {
      this.pos++;
    }
  }

  private peek(offset = 0): string {
    return this.pos + offset < this.input.length ? this.input[this.pos + offset] : '';
  }

  private isDigit(ch: string): boolean {
    return ch >= '0' && ch <= '9';
  }

  private isAlpha(ch: string): boolean {
    return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z');
  }

  private readString(): Token {
    const start = this.pos;
    this.pos++; // skip opening quote
    let str = '';
    while (this.pos < this.input.length) {
      if (this.input[this.pos] === '"') {
        if (this.peek(1) === '"') {
          str += '"';
          this.pos += 2;
        } else {
          this.pos++; // skip closing quote
          break;
        }
      } else {
        str += this.input[this.pos];
        this.pos++;
      }
    }
    return { type: 'STRING', value: str, pos: start };
  }

  private readNumber(): Token {
    const start = this.pos;
    while (this.pos < this.input.length && this.isDigit(this.input[this.pos])) {
      this.pos++;
    }
    if (this.input[this.pos] === '.' && this.isDigit(this.peek(1))) {
      this.pos++; // skip '.'
      while (this.pos < this.input.length && this.isDigit(this.input[this.pos])) {
        this.pos++;
      }
    }
    // Scientific notation (e.g. 1e10, 2.5E-3)
    if (this.input[this.pos] === 'e' || this.input[this.pos] === 'E') {
      this.pos++;
      if (this.input[this.pos] === '+' || this.input[this.pos] === '-') {
        this.pos++;
      }
      while (this.pos < this.input.length && this.isDigit(this.input[this.pos])) {
        this.pos++;
      }
    }
    return { type: 'NUMBER', value: this.input.substring(start, this.pos), pos: start };
  }

  private readQuotedSheetReference(): Token {
    const start = this.pos;
    this.pos++; // skip opening single quote
    let sheetName = '';
    while (this.pos < this.input.length && this.input[this.pos] !== "'") {
      sheetName += this.input[this.pos];
      this.pos++;
    }
    if (this.input[this.pos] === "'") {
      this.pos++; // skip closing single quote
    }
    if (this.input[this.pos] === '!') {
      this.pos++; // skip '!'
      // Now read the cell/range after the '!'
      const refToken = this.readIdentifierOrRef();
      return {
        type: refToken.type,
        value: `'${sheetName}'!${refToken.value}`,
        pos: start,
      };
    }
    return { type: 'IDENTIFIER', value: sheetName, pos: start };
  }

  private readIdentifierOrRef(): Token {
    const start = this.pos;
    while (
      this.pos < this.input.length &&
      (this.isAlpha(this.input[this.pos]) ||
        this.isDigit(this.input[this.pos]) ||
        this.input[this.pos] === '$' ||
        this.input[this.pos] === '_' ||
        this.input[this.pos] === '!')
    ) {
      // If we see '!', include the sheet qualifier
      this.pos++;
    }

    const raw = this.input.substring(start, this.pos);
    const upper = raw.toUpperCase();

    if (upper === 'TRUE' || upper === 'FALSE') {
      return { type: 'BOOLEAN', value: upper, pos: start };
    }

    // Check if cell reference (e.g. A1, $B$10, Sheet1!A1)
    const cellMatch = raw.match(/^(?:([A-Za-z0-9_]+)!|\'([^\']+)\'!)?(\$?[A-Za-z]+)(\$?[0-9]+)$/);
    if (cellMatch) {
      return { type: 'CELL_REF', value: raw, pos: start };
    }

    return { type: 'IDENTIFIER', value: raw, pos: start };
  }
}
