const writeLog = (level, message, metadata = {}) => {
    const entry = {
        ...metadata,
        timestamp: new Date().toISOString(),
        level,
        message,
        service: "happus-erp-api",
    };

    const output = JSON.stringify(entry);

    if (level === "error") {
        console.error(output);
    } else if (level === "warn") {
        console.warn(output);
    } else {
        console.log(output);
    }
};

const logger = {
    info: (message, metadata) =>
        writeLog("info", message, metadata),

    warn: (message, metadata) =>
        writeLog("warn", message, metadata),

    error: (message, metadata) =>
        writeLog("error", message, metadata),
};

module.exports = logger;