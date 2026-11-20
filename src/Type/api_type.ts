import type { User } from "./user";

export type StandardAPIResult = {
	STATUS: boolean
};

export type GetSessionSelf = {
	STATUS: boolean,
	USER: User
};