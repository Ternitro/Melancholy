import { For, Show } from 'solid-js'

export function getPageNumbers(current: number, total: number): (number | '…')[] {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1)
  const pages = new Set<number>([1, total, current, current - 1, current + 1])
  if (current <= 3) [2, 3, 4].forEach((page) => pages.add(page))
  if (current >= total - 2) [total - 3, total - 2, total - 1].forEach((page) => pages.add(page))
  const sorted = [...pages].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b)
  const result: (number | '…')[] = []
  let previous = 0
  for (const page of sorted) {
    if (page - previous > 1) result.push('…')
    result.push(page)
    previous = page
  }
  return result
}

export default function Pagination(props: {
  page: number
  pageCount: number
  hrefFor: (page: number) => string
  onChange: (page: number) => void
}) {
  const go = (event: MouseEvent, page: number) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    props.onChange(page)
  }
  return (
    <Show when={props.pageCount > 1}>
      <nav data-pagination aria-label="文章分页">
        <Show
          when={props.page > 1}
          fallback={
            <span aria-label="上一页" aria-disabled="true">
              <span aria-hidden="true">‹</span>
            </span>
          }
        >
          <a href={props.hrefFor(props.page - 1)} aria-label="上一页" onClick={(event) => go(event, props.page - 1)}>
            <span aria-hidden="true">‹</span>
          </a>
        </Show>
        <div>
          <For each={getPageNumbers(props.page, props.pageCount)}>
            {(number) =>
              number === '…' ? (
                <span class="pagination-ellipsis" aria-hidden="true">
                  …
                </span>
              ) : (
                <a
                  href={props.hrefFor(number)}
                  aria-current={number === props.page ? 'page' : undefined}
                  onClick={(event) => go(event, number)}
                >
                  {number}
                </a>
              )
            }
          </For>
        </div>
        <Show
          when={props.page < props.pageCount}
          fallback={
            <span aria-label="下一页" aria-disabled="true">
              <span aria-hidden="true">›</span>
            </span>
          }
        >
          <a href={props.hrefFor(props.page + 1)} aria-label="下一页" onClick={(event) => go(event, props.page + 1)}>
            <span aria-hidden="true">›</span>
          </a>
        </Show>
      </nav>
    </Show>
  )
}
