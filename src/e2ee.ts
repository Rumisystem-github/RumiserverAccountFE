import { ARGON2_PARAMS, gen_masterkey } from "./E2EE/masterkey";
import { init } from "./main";
import { api_get, api_post, api_post_xml } from "./Tool/api";
import type { GetVaultStatus, StandardAPIResult } from "./Type/api_type";

window.addEventListener("load", async function() {
	await init();

	if (await is_vault_settinged() == false) {
		const master_key = await gen_masterkey();
		await regist_masterkey_salt(master_key.salt);
	}
});

/**
 * 金庫はセットアップ済みか？
 */
async function is_vault_settinged(): Promise<boolean> {
	let result = await api_get<GetVaultStatus>("/api/vault/status");
	return result.SETTINGED;
}

async function regist_masterkey_salt(salt: Uint8Array) {
	

	let result = await api_post_xml<StandardAPIResult>("/api/vault", {
		SALT: salt.toBase64(),
		ALGORITHM: "ARGON2ID",
		VERSION: 1,
		MEMORY: ARGON2_PARAMS.memorySize,
		ITERATION: ARGON2_PARAMS.iterations,
		PARALLELISM: ARGON2_PARAMS.parallelism
	});

	if (result.STATUS == false) {
		throw new Error("失敗！");
	}
}