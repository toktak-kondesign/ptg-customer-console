import Link from "next/link";
import React from "react";

interface BreadcrumbProps {
  pageTitle: string;
  pageName: string[];
  // Optional paths for each page name (except the last one)
  paths?: string[];
}

const PageBreadCrumb: React.FC<BreadcrumbProps> = ({ pageTitle, pageName, paths = [] }) => {
  // Make sure paths array matches the pageName length (minus last item)
  const safeLinks = paths.length > 0 ? paths : pageName.slice(0, -1).map((_, i) => `/${pageName.slice(0, i + 1).join('/')}`.toLowerCase());
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
      <h2
        className="text-xl font-semibold text-gray-800 dark:text-white/90"
        x-text="pageName"
      >
        {pageTitle}
      </h2>
      <nav>
        <ol className="flex items-center gap-1.5">
          <li>
            <Link
              className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400"
              href="/"
            >
              Home
              <svg
                className="stroke-current"
                width="17"
                height="16"
                viewBox="0 0 17 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M6.0765 12.667L10.2432 8.50033L6.0765 4.33366"
                  stroke=""
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
          </li>
          {pageName.map((name, index) => (
            <li key={index} className="inline-flex items-center gap-1.5 text-sm text-gray-800 dark:text-white/90">
              {index < pageName.length - 1 && safeLinks[index] && safeLinks[index] !== '' ? (
                <Link
                  href={safeLinks[index]}
                  className="hover:text-blue-500 transition-colors"
                >
                  {name}
                </Link>
              ) : (
                <span>{name}</span>
              )}
              {index < pageName.length - 1 && (
                <svg
                  className="stroke-current"
                  width="17"
                  height="16"
                  viewBox="0 0 17 16"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M6.0765 12.667L10.2432 8.50033L6.0765 4.33366"
                    stroke=""
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
};

export default PageBreadCrumb;