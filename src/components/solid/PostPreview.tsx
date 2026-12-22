import type { PostCard } from '~/lib/posts'
import Icon from './Icon'
import { withBase } from '~/config'

export default function PostPreview(props: { post: PostCard; onCategoryClick?: (category: string) => void }) {
  const post = () => props.post
  const href = () => withBase(`/blogs/${post().slug}/`)
  return (
    <article class={`post-preview${post().cover ? '' : ' post-preview--no-image'}`}>
      <div>
        <div class="post-preview__meta">
          <a
            class="post-preview__category"
            href={withBase(`/blogs/?category=${encodeURIComponent(post().categoryPath)}`)}
            onClick={(event) => {
              if (!props.onCategoryClick) return
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
              event.preventDefault()
              props.onCategoryClick(post().categoryPath)
            }}
          >
            {post().categories.join(' / ')}
          </a>
          <span class="post-preview__stat">
            <Icon name="calendar" />
            <time datetime={post().pubDate}>{post().pubDateLabel}</time>
          </span>
          <span class="post-preview__stat">
            <Icon name="pen" />
            <span>{post().words} 字</span>
          </span>
          <span class="post-preview__stat">
            <Icon name="timer" />
            <span>{post().minutes} 分钟</span>
          </span>
        </div>
        <h2>
          <a href={href()}>{post().title}</a>
          {post().pinned && (
            <span class="post-pin" title="置顶文章">
              置顶
            </span>
          )}
        </h2>
        {post().tags.length > 0 && (
          <div class="post-preview__tags">
            {post().tags.map((tag) => (
              <a href={withBase(`/tags/?tag=${encodeURIComponent(tag)}`)}>#{tag}</a>
            ))}
          </div>
        )}
        {post().description && <p class="post-preview__desc">{post().description}</p>}
      </div>
      {post().cover && (
        <div class="post-preview__media">
          <a href={href()} tabindex="-1" aria-hidden="true">
            <img
              src={post().cover}
              alt={post().coverAlt ?? ''}
              width="500"
              height="281"
              loading="lazy"
              decoding="async"
            />
          </a>
        </div>
      )}
    </article>
  )
}
