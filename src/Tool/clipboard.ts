/**
 * 文字列をクリップボードにコピーする
 * @param text コピーする文字列
 */
export async function copy_text(text: string) {
	await navigator.clipboard.writeText(text);
}
