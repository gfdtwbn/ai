import { ExternalLink } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import { CodeBlock } from '../CodeBlock/CodeBlock';

interface MarkdownRendererProps {
  content: string;
}

interface EmbeddedProduct {
  name: string;
  price?: string;
  image_url?: string;
  button_link?: string;
}

const PRODUCT_TAG_REGEX = /\[ASYNTAI_RT_PRODUCT:(\{[^\n]+\})\]/g;

function extractEmbeddedProducts(rawContent: string): {
  cleanedMarkdown: string;
  products: EmbeddedProduct[];
} {
  const products: EmbeddedProduct[] = [];

  const cleanedMarkdown = rawContent
    .replace(PRODUCT_TAG_REGEX, (_match, jsonStr: string) => {
      try {
        const parsed = JSON.parse(jsonStr) as Partial<EmbeddedProduct>;
        if (typeof parsed.name === 'string' && parsed.name.trim()) {
          products.push({
            name: parsed.name,
            price: typeof parsed.price === 'string' ? parsed.price : undefined,
            image_url: typeof parsed.image_url === 'string' ? parsed.image_url : undefined,
            button_link:
              typeof parsed.button_link === 'string' ? parsed.button_link : undefined,
          });
          return '';
        }
      } catch {
        // Keep original text if JSON is malformed
      }
      return _match;
    })
    .trim();

  return { cleanedMarkdown, products };
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  const { cleanedMarkdown, products } = extractEmbeddedProducts(content);

  return (
    <div className="space-y-3">
      <div className="asyntai-prose">
        <ReactMarkdown
          remarkPlugins={[remarkGfm, remarkMath]}
          rehypePlugins={[rehypeKatex]}
          components={{
            code({ className, children, ...props }) {
              const match = /language-(\w+)/.exec(className || '');
              const rawCode = String(children).replace(/\n$/, '');
              const isBlock = Boolean(match) || rawCode.includes('\n');

              if (isBlock) {
                return <CodeBlock language={match?.[1] ?? 'text'} code={rawCode} />;
              }

              return (
                <code className="inline-code" {...props}>
                  {children}
                </code>
              );
            },
            pre({ children }) {
              return <>{children}</>;
            },
            table({ children }) {
              return (
                <div className="my-3.5 overflow-x-auto rounded-lg border border-[var(--border-subtle)]">
                  <table>{children}</table>
                </div>
              );
            },
            a({ href, children }) {
              return (
                <a href={href} target="_blank" rel="noopener noreferrer">
                  {children}
                </a>
              );
            },
          }}
        >
          {cleanedMarkdown}
        </ReactMarkdown>
      </div>

      {products.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
          {products.map((product, index) => (
            <a
              key={`${product.name}-${index}`}
              href={product.button_link || '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between gap-2.5 p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]/60 transition-colors"
            >
              <div className="min-w-0">
                <div className="text-sm font-medium text-[var(--text-primary)] truncate">
                  {product.name}
                </div>
                {product.price && (
                  <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {product.price}
                  </div>
                )}
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-[var(--text-tertiary)] group-hover:text-[var(--accent)] shrink-0 transition-colors" />
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
