import { WORDLIST } from "./word_list";

const WORD_COUNT = 50;

export function gen_passphrase(): string {
	const size = WORDLIST.length;
	if (size !== 2048) {
		throw new Error(`単語数が2048ではありません: ${size}`);
	}

	const buf = new Uint16Array(WORD_COUNT);
	crypto.getRandomValues(buf);

	const words: string[] = [];
	for (let i = 0; i < WORD_COUNT; i++) {
		words.push(WORDLIST[buf[i] & 0x7ff]);
	}

	return words.join(" ");
}
