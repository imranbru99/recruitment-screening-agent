import { revalidatePath } from "next/cache";

export function touch(paths: string[]) {
  for (const path of new Set(paths)) revalidatePath(path);
}
