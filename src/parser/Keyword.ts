export enum Keyword {
	// type literal
	NOTHING  = 'nothing',
	BOOL     = 'bool',
	SYM      = 'sym',
	INT      = 'int',
	NAT      = 'nat',
	FLOAT    = 'float',
	STR      = 'str',
	ANYTHING = 'anything',

	// value literal
	NULL  = 'null',
	FALSE = 'false',
	TRUE  = 'true',

	// operator
	MUTABLE = 'mut',
	AS      = 'as',
	AS_QUST = 'as?',
	AS_BANG = 'as!',
	IS      = 'is',
	ISNT    = '!is',
	IF      = 'if',
	THEN    = 'then',
	ELSE    = 'else',
	SWITCH  = 'switch',
	CASE    = 'case',
	DEFAULT = 'default',

	// storage
	TYPE   = 'type',
	LET    = 'val',
	FUNC   = 'func',
	CLAIM  = 'claim',
	SET    = 'set',
	DELETE = 'delete',
	BLANK  = '_',
	PUN    = '$',
	WITH   = 'with',
	REF    = 'ref',
	VOID   = 'void',

	// modifier
	NARROWS  = 'narrows',
	WIDENS   = 'widens',
	NOMINAL  = 'nominal',
	WRITABLE = 'mut', // eslint-disable-line @typescript-eslint/no-duplicate-enum-values

	// control
	UNLESS = 'unless',
	WHILE  = 'while',
	UNTIL  = 'until',
	FOR    = 'for',
	IN     = 'in',
	DO     = 'do',
	BREAK  = 'break',
	SKIP   = 'skip',
	RETURN = 'return',
	PANIC  = 'panic',
}



/** An iterable list of unique keywords. */
export const KEYWORDS: readonly Keyword[] = [...new Set<Keyword>(Object.values(Keyword))];
