const { test } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const { randomUUID } = require("node:crypto");

Object.assign(process.env, {
    NODE_ENV: "test",
    PORT: "5000",
    MONGODB_URI: "mongodb://127.0.0.1:27017",
    MONGODB_DB_NAME: "happus_erp_test",
    CLIENT_URL: "http://localhost:5173",
    TRUST_PROXY_HOPS: "0",
    JWT_ACCESS_SECRET: "a".repeat(64),
    JWT_ACCESS_EXPIRES_IN: "15m",
    REFRESH_TOKEN_EXPIRES_DAYS: "7",
    BCRYPT_SALT_ROUNDS: "10",
});

const {
    generateAccessToken,
    verifyAccessToken,
} = require("../src/services/token.service");

const USER_ID = "507f1f77bcf86cd799439011";
const SESSION_ID = "507f1f77bcf86cd799439012";

const SIGNING_KEY = Buffer.from(
    process.env.JWT_ACCESS_SECRET,
    "hex"
);

const ISSUER = "happus-erp-api";
const AUDIENCE = "happus-erp-client";

const createAccessToken = () =>
    generateAccessToken({
        userId: USER_ID,
        sessionId: SESSION_ID,
    });

const createCustomToken = (
    payloadOverrides = {},
    optionOverrides = {},
    key = SIGNING_KEY
) => {
    return jwt.sign(
        {
            sid: SESSION_ID,
            type: "access",
            ...payloadOverrides,
        },
        key,
        {
            algorithm: "HS256",
            issuer: ISSUER,
            audience: AUDIENCE,
            subject: USER_ID,
            jwtid: randomUUID(),
            expiresIn: "15m",
            ...optionOverrides,
        }
    );
};

const assertTokenError = (
    token,
    code = "INVALID_ACCESS_TOKEN"
) => {
    assert.throws(
        () => verifyAccessToken(token),
        (error) => {
            assert.equal(error.statusCode, 401);
            assert.equal(error.code, code);

            return true;
        }
    );
};

// Token generation

test("Generates valid JWT access token", () => {
    const token = createAccessToken();

    assert.equal(typeof token, "string");
    assert.equal(token.split(".").length, 3);
});

test("Access token contains correct user ID", () => {
    const payload = jwt.decode(createAccessToken());

    assert.equal(payload.sub, USER_ID);
});

test("Access token contains correct session ID", () => {
    const payload = jwt.decode(createAccessToken());

    assert.equal(payload.sid, SESSION_ID);
});

test("Access token contains correct token type", () => {
    const payload = jwt.decode(createAccessToken());

    assert.equal(payload.type, "access");
});

test("Access token uses configured issuer", () => {
    const payload = jwt.decode(createAccessToken());

    assert.equal(payload.iss, ISSUER);
});

test("Access token uses configured audience", () => {
    const payload = jwt.decode(createAccessToken());

    assert.equal(payload.aud, AUDIENCE);
});

test("Access token uses HS256 algorithm", () => {
    const decoded = jwt.decode(
        createAccessToken(),
        { complete: true }
    );

    assert.equal(decoded.header.alg, "HS256");
});

test("Access token expires after fifteen minutes", () => {
    const payload = jwt.decode(createAccessToken());

    assert.equal(payload.exp - payload.iat, 900);
});

test("Access tokens contain unique token IDs", () => {
    const first = jwt.decode(createAccessToken());
    const second = jwt.decode(createAccessToken());

    assert.ok(first.jti);
    assert.ok(second.jti);
    assert.notEqual(first.jti, second.jti);
});

test("Access token excludes sensitive user information", () => {
    const payload = jwt.decode(createAccessToken());

    const restrictedFields = [
        "password",
        "passwordHash",
        "email",
        "phone",
        "username",
        "roles",
        "permissions",
        "refreshToken",
    ];

    for (const field of restrictedFields) {
        assert.equal(
            Object.hasOwn(payload, field),
            false
        );
    }
});

test("Token generation rejects invalid user ID", () => {
    assert.throws(() =>
        generateAccessToken({
            userId: "invalid-user-id",
            sessionId: SESSION_ID,
        })
    );
});

test("Token generation rejects invalid session ID", () => {
    assert.throws(() =>
        generateAccessToken({
            userId: USER_ID,
            sessionId: "invalid-session-id",
        })
    );
});

// Successful verification

test("Verifies valid access token", () => {
    const result = verifyAccessToken(
        createAccessToken()
    );

    assert.equal(result.userId, USER_ID);
    assert.equal(result.sessionId, SESSION_ID);
});

test("Verification returns normalized token metadata", () => {
    const token = createAccessToken();
    const payload = jwt.decode(token);

    const result = verifyAccessToken(token);

    assert.deepEqual(result, {
        userId: payload.sub,
        sessionId: payload.sid,
        tokenId: payload.jti,
        issuedAt: payload.iat,
        expiresAt: payload.exp,
    });
});

// Invalid token inputs

test("Rejects undefined access token", () => {
    assertTokenError(undefined);
});

test("Rejects null access token", () => {
    assertTokenError(null);
});

test("Rejects numeric access token", () => {
    assertTokenError(123456);
});

test("Rejects empty access token", () => {
    assertTokenError("");
});

test("Rejects malformed access token", () => {
    assertTokenError("invalid-token");
});

test("Rejects excessively large access token", () => {
    assertTokenError("a".repeat(4097));
});

// Signature and algorithm security

test("Rejects token signed with incorrect secret", () => {
    const token = createCustomToken(
        {},
        {},
        Buffer.from("b".repeat(64), "hex")
    );

    assertTokenError(token);
});

test("Rejects token with modified payload", () => {
    const token = createAccessToken();

    const [header, payload, signature] =
        token.split(".");

    const decodedPayload = JSON.parse(
        Buffer.from(payload, "base64url")
            .toString("utf8")
    );

    decodedPayload.sub =
        "507f1f77bcf86cd799439099";

    const modifiedPayload = Buffer.from(
        JSON.stringify(decodedPayload)
    ).toString("base64url");

    const modifiedToken =
        `${header}.${modifiedPayload}.${signature}`;

    assertTokenError(modifiedToken);
});

test("Rejects unsupported signing algorithm", () => {
    const token = createCustomToken(
        {},
        { algorithm: "HS384" }
    );

    assertTokenError(token);
});

test("Rejects unsigned JWT token", () => {
    const token = jwt.sign(
        {
            sub: USER_ID,
            sid: SESSION_ID,
            type: "access",
        },
        null,
        { algorithm: "none" }
    );

    assertTokenError(token);
});

// Claims validation

test("Rejects token with incorrect issuer", () => {
    const token = createCustomToken(
        {},
        { issuer: "untrusted-api" }
    );

    assertTokenError(token);
});

test("Rejects token with incorrect audience", () => {
    const token = createCustomToken(
        {},
        { audience: "untrusted-client" }
    );

    assertTokenError(token);
});

test("Rejects expired access token", () => {
    const token = createCustomToken(
        {},
        { expiresIn: -60 }
    );

    assertTokenError(
        token,
        "ACCESS_TOKEN_EXPIRED"
    );
});

test("Rejects token that is not yet active", () => {
    const token = createCustomToken(
        {},
        { notBefore: "60s" }
    );

    assertTokenError(token);
});

test("Rejects incorrect token type", () => {
    const token = createCustomToken({
        type: "refresh",
    });

    assertTokenError(token);
});

test("Rejects token with missing type", () => {
    const token = createCustomToken({
        type: undefined,
    });

    assertTokenError(token);
});

test("Rejects token with invalid subject", () => {
    const token = createCustomToken(
        {},
        { subject: "invalid-user-id" }
    );

    assertTokenError(token);
});

test("Rejects token with invalid session ID", () => {
    const token = createCustomToken({
        sid: "invalid-session-id",
    });

    assertTokenError(token);
});

test("Rejects token with missing session ID", () => {
    const token = createCustomToken({
        sid: undefined,
    });

    assertTokenError(token);
});

test("Rejects token with missing expiry claim", () => {
    const options = {
        algorithm: "HS256",
        issuer: ISSUER,
        audience: AUDIENCE,
        subject: USER_ID,
        jwtid: randomUUID(),
    };

    const token = jwt.sign(
        {
            sid: SESSION_ID,
            type: "access",
        },
        SIGNING_KEY,
        options
    );

    assertTokenError(token);
});

test("Rejects token with missing issued-at claim", () => {
    const token = createCustomToken(
        {},
        { noTimestamp: true }
    );

    assertTokenError(token);
});

test("Rejects token with missing token ID", () => {
    const token = jwt.sign(
        {
            sid: SESSION_ID,
            type: "access",
        },
        SIGNING_KEY,
        {
            algorithm: "HS256",
            issuer: ISSUER,
            audience: AUDIENCE,
            subject: USER_ID,
            expiresIn: "15m",
        }
    );

    assertTokenError(token);
});