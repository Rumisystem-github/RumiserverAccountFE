import { gen_passphrase } from "../Tool/passphrase";
import { argon2id } from "hash-wasm";

type GenedMasterKey = {
	passphrase: string,
	salt: Uint8Array,
	key: Uint8Array,
	param: {
		algorithm: "ARGON2ID",
		version: 1,
		memory: number,
		iteration: number,
		parallelism: number
	}
};

export const ARGON2_PARAMS = {
	memorySize: 262144,
	iterations: 10,
	parallelism: 4,
	hashLength: 32,
} as const;
const SALT_BYTES = 16;

function gen_salt(): Uint8Array {
	const salt = new Uint8Array(SALT_BYTES);
	crypto.getRandomValues(salt);
	return salt;
}

function sanitize_passphrase(input: string): string {
	return input.trim().toLowerCase().split(/\s+/).join(" ");
}

export async function gen_masterkey(): Promise<GenedMasterKey> {
	const passphrase = gen_passphrase();
	const salt = gen_salt();
	const key = await argon2id({
		password: sanitize_passphrase(passphrase),
		salt: salt,
		parallelism: ARGON2_PARAMS.parallelism,
		iterations: ARGON2_PARAMS.iterations,
		memorySize: ARGON2_PARAMS.memorySize,
		hashLength: ARGON2_PARAMS.hashLength,
		outputType: "binary",
	});

	return {
		passphrase: passphrase,
		salt: salt,
		key: key,
		param: {
			algorithm: "ARGON2ID",
			version: 1,
			memory: ARGON2_PARAMS.memorySize,
			iteration: ARGON2_PARAMS.iterations,
			parallelism: ARGON2_PARAMS.parallelism
		}
	};
}