import { COMPRESSED_WORDLIST, TRIE_NODE_COUNT } from '../data/wordlistCompressed';

const WORD_FLAG = 32;
const LETTER_MASK = 31;

export class DictionaryTrie {
  private readonly firstChild: Uint32Array;
  private readonly nextSibling: Uint32Array;
  private readonly meta: Uint8Array;
  private nodeCount = 1; // 0 is root

  constructor(compressed: string, capacity: number) {
    this.firstChild = new Uint32Array(capacity);
    this.nextSibling = new Uint32Array(capacity);
    this.meta = new Uint8Array(capacity);
    this.unpack(compressed);
  }

  private unpack(packed: string): void {
    const pathNodes = new Uint32Array(20);
    let i = 0;
    const len = packed.length;

    while (i < len) {
      const c0 = packed.charCodeAt(i);
      i += 1;
      const prefixLen = c0 <= 57 ? c0 - 48 : c0 - 55;
      let curr = prefixLen === 0 ? 0 : pathNodes[prefixLen - 1];
      let depth = prefixLen;

      while (i < len) {
        const ch = packed.charCodeAt(i);
        if (ch < 97) break; // Next prefix-length header
        i += 1;
        const letter = ch - 97;

        let child = this.firstChild[curr];
        if (child === 0 || (this.meta[child] & LETTER_MASK) !== letter) {
          const id = this.nodeCount;
          this.nodeCount += 1;
          this.meta[id] = letter;
          this.nextSibling[id] = child;
          this.firstChild[curr] = id;
          child = id;
        }
        pathNodes[depth] = child;
        depth += 1;
        curr = child;
      }
      this.meta[curr] |= WORD_FLAG;
    }
  }

  public stepChar(nodeId: number, charCodeLower: number): number {
    if (nodeId < 0) return -1;
    const target = charCodeLower - 97;
    if (target < 0 || target > 25) return -1;
    let child = this.firstChild[nodeId];
    while (child !== 0) {
      if ((this.meta[child] & LETTER_MASK) === target) {
        return child;
      }
      child = this.nextSibling[child];
    }
    return -1;
  }

  /**
   * Advances from `nodeId` along a tile token (e.g. "A", "T", or compound "Qu").
   * Returns -1 if the resulting prefix is not in the Trie.
   */
  public stepToken(nodeId: number, token: string): number {
    let curr = nodeId;
    for (let i = 0; i < token.length; i += 1) {
      const lower = token.charCodeAt(i) | 32;
      curr = this.stepChar(curr, lower);
      if (curr < 0) return -1;
    }
    return curr;
  }

  public isTerminal(nodeId: number): boolean {
    if (nodeId <= 0) return false;
    return (this.meta[nodeId] & WORD_FLAG) !== 0;
  }

  public isWord(word: string): boolean {
    if (word.length < 3) return false;
    const node = this.stepToken(0, word);
    return node > 0 && this.isTerminal(node);
  }

  public startsWith(prefix: string): boolean {
    if (prefix.length === 0) return true;
    return this.stepToken(0, prefix) >= 0;
  }
}

let sharedTrie: DictionaryTrie | null = null;

export function getDictionaryTrie(): DictionaryTrie {
  if (!sharedTrie) {
    sharedTrie = new DictionaryTrie(COMPRESSED_WORDLIST, TRIE_NODE_COUNT);
  }
  return sharedTrie;
}

export function createTrieFromWords(words: string[]): DictionaryTrie {
  const sorted = Array.from(
    new Set(words.map((w) => w.trim().toLowerCase()).filter((w) => /^[a-z]{3,15}$/.test(w))),
  ).sort();
  const hex = '0123456789ABCDEF';
  let packed = '';
  let prev = '';
  let est = 16;
  for (const w of sorted) {
    let p = 0;
    while (p < prev.length && p < w.length && prev[p] === w[p] && p < 15) {
      p += 1;
    }
    packed += hex[p] + w.slice(p);
    est += w.length - p + 1;
    prev = w;
  }
  return new DictionaryTrie(packed, est);
}
