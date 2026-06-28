import { Role } from "discord.js";
import { logRoleDelete } from "../modules/logging/index.js";
export default {
  name: "roleDelete",
  async execute(role: Role): Promise<void> {
    await logRoleDelete(role.client, role);
  },
};
