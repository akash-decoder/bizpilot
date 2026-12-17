import { checkCloudConfig } from "./src/server/config.mjs";
checkCloudConfig(process.env);
export default { devIndicators: false, poweredByHeader: false };
