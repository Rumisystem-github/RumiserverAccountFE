//ルビ表示: 設定がshowなら<ruby>タグ、hideなら素の文字列にする
//FEでルビ付きの文字列を出すときはこれを使う

function escape_html(text: string): string {
	return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function ruby_html(base: string, reading: string, ruby_setting: string): string {
	if (ruby_setting != "show") {
		return escape_html(base);
	}
	return "<ruby>" + escape_html(base) + "<rp>(</rp><rt>" + escape_html(reading) + "</rt><rp>)</rp></ruby>";
}
