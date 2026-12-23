import NextAuth from "next-auth";
import { authOptions } from "@/lib/server/auth";
import { teamMode } from "@/lib/server/db";

const auth = NextAuth(authOptions);
const handler = (req: Request, ctx: unknown) => (teamMode ? auth(req, ctx) : new Response(null, { status: 404 }));
export { handler as GET, handler as POST };
