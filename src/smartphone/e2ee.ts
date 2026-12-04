import { show_yes_no } from "webdialog";
import { ARGON2_PARAMS, gen_masterkey } from "../E2EE/masterkey";
import { save_masterkey_with_passcode } from "../E2EE/passcode";
import { get_user, init } from "./main";
import { api_get, api_post_xml } from "../Tool/api";
import { copy_text } from "../Tool/clipboard";
import { encrypt, import_key } from "../Tool/encrypt";
import type { GetVaultStatus, StandardAPIResult } from "../Type/api_type";

let mel = {
	settinged: document.getElementById("VAULT_SETTINGED")! as HTMLDivElement,
	initial_setting: {
		parent: document.getElementById("INITIAL_SETTING")! as HTMLDivElement,
		wait: document.getElementById("INITIAL_SETTING_WAIT")! as HTMLDivElement,
		info: {
			parent: document.getElementById("INITIAL_SETTING_INFO")! as HTMLDivElement,
			passphrase: document.getElementById("INITIAL_SETTING_INFO_PASSPHRASE")! as HTMLInputElement,
			dl: document.getElementById("INITIAL_SETTING_INFO_DL")! as HTMLButtonElement,
			copy: document.getElementById("INITIAL_SETTING_INFO_COPY")! as HTMLButtonElement,
			next: document.getElementById("INITIAL_SETTING_INFO_NEXT")! as HTMLButtonElement
		},
		passcode: {
			parent: document.getElementById("INITIAL_SETTING_PASSCODE")! as HTMLDivElement,
			input: document.getElementById("INITIAL_SETTING_PASSCODE_INPUT")! as HTMLInputElement,
			confirm: document.getElementById("INITIAL_SETTING_PASSCODE_CONFIRM")! as HTMLInputElement,
			error: document.getElementById("INITIAL_SETTING_PASSCODE_ERROR")! as HTMLDivElement,
			set: document.getElementById("INITIAL_SETTING_PASSCODE_SET")! as HTMLButtonElement,
			skip: document.getElementById("INITIAL_SETTING_PASSCODE_SKIP")! as HTMLButtonElement
		}
	}
};

window.addEventListener("load", async function() {
	await init();

	if (await is_vault_settinged()) {
		mel.settinged.style.display = "block";
	} else {
		mel.initial_setting.parent.style.display = "block";

		(async function() {
			const master_key = await gen_masterkey();

			mel.initial_setting.wait.style.display = "none";
			mel.initial_setting.info.parent.style.display = "block";

			mel.initial_setting.info.passphrase.value = master_key.passphrase;
			mel.initial_setting.info.dl.onclick = function() {
				const text = `るみさーばー金庫システム\n\nパスフレーズ↓\n${master_key.passphrase}\n`;
				const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
				const url = URL.createObjectURL(blob);
				const a = document.createElement("a");
				a.href = url;
				a.download = "るみさーばー金庫システム.txt";
				a.click();

				URL.revokeObjectURL(url);
			}

			mel.initial_setting.info.copy.onclick = async function() {
				await copy_text(master_key.passphrase);

				const before = mel.initial_setting.info.copy.textContent;
				mel.initial_setting.info.copy.textContent = "コピーしました";
				setTimeout(function() {
					mel.initial_setting.info.copy.textContent = before;
				}, 1500);
			};

			mel.initial_setting.info.next.onclick = async function() {
				const q = await show_yes_no("パスフレーズをきちんと保存しましたか？");
				if (q == false) return;

				//任意のパスコード設定(このデバイス専用。拒否もできる)
				await setting_passcode(master_key.key);

				await regist_masterkey_salt(master_key.key, master_key.salt);

				location.reload();
			};
		})();
	}
});

/**
 * パスコード設定画面を出し、「設定する」か「設定しない」が押されるまで待つ
 * パスコードは任意なので、設定しなくても先へ進む
 */
function setting_passcode(master_key: Uint8Array): Promise<void> {
	return new Promise(function(resolve) {
		mel.initial_setting.info.parent.style.display = "none";
		mel.initial_setting.passcode.parent.style.display = "block";

		mel.initial_setting.passcode.skip.onclick = function() {
			resolve();
		};

		mel.initial_setting.passcode.set.onclick = async function() {
			const passcode = mel.initial_setting.passcode.input.value;
			if (passcode != mel.initial_setting.passcode.confirm.value) {
				mel.initial_setting.passcode.error.textContent = "パスコードが一致しません";
				mel.initial_setting.passcode.error.style.display = "block";
				return;
			}

			try {
				await save_masterkey_with_passcode(master_key, passcode);
			} catch (ex) {
				mel.initial_setting.passcode.error.textContent = (ex as Error).message;
				mel.initial_setting.passcode.error.style.display = "block";
				return;
			}

			resolve();
		};
	});
}

/**
 * 金庫はセットアップ済みか？
 */
async function is_vault_settinged(): Promise<boolean> {
	let result = await api_get<GetVaultStatus>("/api/vault/status");
	return result.SETTINGED;
}

async function regist_masterkey_salt(master_key: Uint8Array, salt: Uint8Array) {
	const check_encrypted = await encrypt((await import_key(master_key)), new TextEncoder().encode(get_user().ID));

	let result = await api_post_xml<StandardAPIResult>("/api/vault", {
		SALT: salt.toBase64(),
		ALGORITHM: "ARGON2ID",
		VERSION: 1,
		MEMORY: ARGON2_PARAMS.memorySize,
		ITERATION: ARGON2_PARAMS.iterations,
		PARALLELISM: ARGON2_PARAMS.parallelism,
		CHECK_CIPHER: check_encrypted.cipher.toBase64(),
		CHECK_IV: check_encrypted.iv.toBase64(),
		CHECK_TAG: check_encrypted.tag.toBase64()
	});

	if (result.STATUS == false) {
		throw new Error("失敗！");
	}
}