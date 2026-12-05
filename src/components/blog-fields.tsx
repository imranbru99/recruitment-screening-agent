import { CheckField, Field, TextArea } from "@/components/ui";

export function BlogFields({
  post,
}: {
  post?: { id: string; title: string; slug: string; excerpt: string; content: string; published: boolean };
}) {
  return (
    <>
      {post ? <input type="hidden" name="id" value={post.id} /> : null}
      <Field label="Title" name="title" required defaultValue={post?.title} maxLength={160} />
      <Field label="Slug" name="slug" required defaultValue={post?.slug} hint="Lowercase words separated by hyphens." />
      <TextArea label="Excerpt" name="excerpt" required rows={3} defaultValue={post?.excerpt} maxLength={300} />
      <TextArea label="Content" name="content" required rows={14} defaultValue={post?.content} hint="Separate paragraphs with a blank line. Start a line with ## for a heading or - for a list." />
      <CheckField label="Published" name="published" value="true" defaultChecked={post ? post.published : false} />
    </>
  );
}
