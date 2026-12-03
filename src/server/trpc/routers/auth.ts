import { publicProcedure, createTRPCRouter } from '../init'

/**
 * Identity resolution for the client. Returns `null` for anonymous requests
 * so the UI can render login prompts without handling 401 errors.
 */
export const authRouter = createTRPCRouter({
  me: publicProcedure.query(({ ctx }) => ctx.user),
})
