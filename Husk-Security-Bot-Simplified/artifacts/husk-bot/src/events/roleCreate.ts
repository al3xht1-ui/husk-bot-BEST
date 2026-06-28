import { Role } from "discord.js";
import { logRoleCreate } from "../modules/logging/index.js";
export default {
  name: "roleCreate",
  async execute(role: Role): Promise<void> {
    await logRoleCreate(role.client, role);
  },
};
