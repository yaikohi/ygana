import { builder } from "kuromoji";
import type { Token } from "./annotate";

export interface JapaneseTokenizer {
  tokenize(text: string): readonly Token[];
}

export function loadTokenizer(dicPath: string): Promise<JapaneseTokenizer> {
  return new Promise((resolve, reject) => {
    builder({ dicPath }).build((err, tokenizer) => {
      if (err) {
        reject(err);
        return;
      }
      resolve({
        tokenize: (text) => tokenizer.tokenize(text),
      });
    });
  });
}
