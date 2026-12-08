import type { User } from "./user";

export type StandardAPIResult = {
	STATUS: boolean
};

export type GetSessionSelf = {
	STATUS: boolean,
	USER: User
};

export type GetTotp = {
	STATUS: boolean,
	SETTINGED: boolean
};

export type PostPrepareTotp = {
	STATUS: boolean,
	KEY_BASE64: string,
	KEY_BASE32: string,
	URL: string
};

export type GetVaultStatus = {
	STATUS: boolean,
	SETTINGED: boolean
};
export type PostReset = {
	STATUS: boolean,
	TOTP_REQUIRED: boolean
};

export type GetReset = {
	STATUS: boolean
};

export type PostResetConsume = {
	STATUS: boolean,
	PASSWORD: string
};

export type PostPassword = {
	STATUS: boolean,
	PASSWORD: string
};
