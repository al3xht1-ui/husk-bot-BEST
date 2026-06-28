import { Role } from "discord.js";
import { logRoleUpdate } from "../modules/logging/index.js";
export default {
  name: "roleUpdate",
  async execute(oldRole: Role, newRole: Role): Promise<void> {
    await logRoleUpdate(newRole.client, oldRole, newRole);
  },
};
