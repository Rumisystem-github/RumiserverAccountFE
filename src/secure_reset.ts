import { XMLBuilder, XMLParser } from "fast-xml-parser";

let target_user_id: string;
let mel ={
	terminal: document.getElementById("TERMINAL")! as HTMLDivElement
};

window.addEventListener("load", async function() {
	println("アカウントのセキュリティリセットへようこそ。");
	println("ここでアカウントのパスワードリセット等が可能です。");
	println("間違えた場合、ページを再読込すれば最初から戻ります。");
	println("(途中から始める機能はめんどうくさいのだよ)");
	println("\n");

	//ユーザーIDは覚えてますか？
	const q_remember_user_id = await question_y_n("ユーザーIDは覚えていますか？");

	if (q_remember_user_id) {
		//ユーザーIDから検索し、本当に居るかチェック
		const user_uid = await question_text("ユーザーIDをお願いします", "ユーザーID 例: Rumisan");
		println(`ユーザー${user_uid}をサーバーに問い合わせています...`);

		const uid_result = await get_user_from_uid(user_uid);
		if (uid_result["STATUS"] == false) {
			println("ユーザーが存在しません", "FF0000");
			return;
		}

		target_user_id = (uid_result["USER"]["ID"] as number).toString();
		reset_start();
		return;
	} else {
		//アドレスから検索する
		const q_remember_address = await question_y_n("使用したアドレスは覚えていますか？");
		if (q_remember_address == false) {
			println("これではユーザーの特定が出来ません。");
			println("残念ながら、新しくアカウントを作成してください。");
			return;
		}

		while (true) {
			const address = await question_text("アドレスをお願いします", "アドレス 例: i_love_tax@example.go.jp");
			println(`アドレス${address}をサーバーに問い合わせています...`);

			//ユーザーIDを問い合わせる
			const address_result = await ajax( { "ADDRESS": address } );
			if (address_result["STATUS"] == false) {
				println("サーバーがエラーを返しました、たぶんバグです...", "FF0000");
				return;
			}

			if (address_result["USER_ID"] == null) {
				println("そのアドレスを使用したユーザーは居ないようです、再度試してください", "FF0000");
				continue;
			}

			target_user_id = (address_result["USER_ID"] as number).toString();
			reset_start();
			return;
		}
	}
});

async function reset_start() {
	println(`ユーザーを捕捉: ID[${target_user_id}]`, "00FF00");

	let body: Record<string, unknown> = {
		"USER_ID": target_user_id
	};

	while (true) {
		println(`サーバーに問い合わせています...`);

		const result = await ajax( body );
		if (result["STATUS"] == false) {
			println("サーバーエラーです、たぶんバグった", "FF0000");
			return;
		}

		if (result["REQUIRE"] == null) break;

		switch (result["REQUIRE"]) {
			case "TOTP": {
				const q_can_totp = await question_y_n("二段階認証のコードを見れる状態ですか？");
				if (q_can_totp) {
					while (true) {
						const totp_code = await question_text("TOTPのコードをお願いします", "000000");
						if (/^\d{6}$/.test(totp_code) == false) {
							println("二段階認証のコードは6桁の数字です、やり直してください。", "FF0000");
							continue;
						}
						body["TOTP"] = totp_code;
						break;
					}
				} else {
					body["TOTP"] = "NONE";
				}
				break;
			}

			case "REASON": {
				println("運営の確認が必要です。", "FF0000");
				await question_y_n("連絡フォームへ転送します、準備はできましたか？");
				window.location.href = "https://form.rumia.me/contact/?to=RSV";
				return;
			}

			default:
				println(`バグりました`, "FF0000");
				return;
		}
	}

	println(`================[ SECURE RESET DONE ]================`, "00FF00");
	println(`パスワードリセットが完了しました。メールを確認してください`);
	println(`また、運営が審査する必要がある場合、メールが届いてない可能性も有ります。`);
	println(`24時間以内に運営が対応するので、それまで待機してください。`);
	println(`=====================================================`, "00FF00");
}

function println(text: string, color?: string) {
	let line_div = document.createElement("DIV") as HTMLDivElement;
	line_div.innerText = text;
	if (color != null) line_div.style.color = `#${color}`;
	mel.terminal.append(line_div);
}

async function question_y_n(text: string): Promise<boolean> {
	let line_div = document.createElement("DIV") as HTMLDivElement;
	line_div.innerText = `${text} [y/n]: `;
	mel.terminal.append(line_div);

	let y_button = document.createElement("BUTTON") as HTMLButtonElement;
	y_button.innerText = "はい";
	line_div.append(y_button);

	let n_button = document.createElement("BUTTON") as HTMLButtonElement;
	n_button.innerText = "いいえ";
	line_div.append(n_button);

	function disable() {
		y_button.onclick = null;
		n_button.onclick = null;

		y_button.setAttribute("disabled", "");
		n_button.setAttribute("disabled", "");
	}

	return new Promise((resolve) => {
		y_button.onclick = function() {
			disable();
			resolve(true);
		}

		n_button.onclick = function() {
			disable();
			resolve(false);
		}
	});
}

async function question_text(text: string, placeholder: string): Promise<string> {
	let line_div = document.createElement("DIV") as HTMLDivElement;
	line_div.innerText = `${text}: `;
	mel.terminal.append(line_div);

	let input = document.createElement("INPUT") as HTMLInputElement;
	input.placeholder = placeholder;
	input.type = "text";
	line_div.append(input);

	let next_button = document.createElement("BUTTON") as HTMLButtonElement;
	next_button.innerText = "次へ";
	line_div.append(next_button);

	input.focus();

	function disable() {
		input.onkeydown = null;
		next_button.onclick = null;

		input.setAttribute("disabled", "");
		next_button.setAttribute("disabled", "");
	}

	return new Promise((resolve) => {
		input.onkeydown = function(e) {
			if (e.key == "Enter") {
				disable();
				resolve(input.value);
			}
		}

		next_button.onclick = function() {
			disable();
			resolve(input.value);
		}
	});
}

async function ajax(body: object) {
	const xml_builder = new XMLBuilder({ ignoreAttributes: false, format: true, suppressEmptyNode: true });
	let request_xml = xml_builder.build(
			{
				REQUEST: body
			}
		);

	let ajax = await fetch(`https://${window.location.host}/api/Secure/Reset`, {
		method: "POST",
		headers: {
			"Content-Type": "application/xml; charset=UTF-8",
			"Accept": "application/xml; charset=UTF-8"
		},
		body: request_xml
	});

	const xml_parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });
	const result = xml_parser.parse(await ajax.text())["RESULT"];

	return result;
}

async function get_user_from_uid(uid: string) {
	let ajax = await fetch(`https://${window.location.host}/api/User?UID=${uid}`, {
		method: "GET",
		headers: {
			"Accept": "application/xml; charset=UTF-8"
		}
	});

	const xml_parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });
	const result = xml_parser.parse(await ajax.text())["RESULT"];

	return result;
}