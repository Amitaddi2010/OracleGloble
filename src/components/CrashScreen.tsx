import React from 'react';

/** Shown in place of a page, or one tab, that stopped working. Kept plain so it cannot fail too. */
export const CrashScreen: React.FC<{ inTab?: boolean }> = ({ inTab = false }) => {
  const Heading = inTab ? 'h2' : 'h1';
  return (
    <div className={inTab ? 'crash crash-tab' : 'crash'} role="alert">
      <Heading>{inTab ? 'This part did not open' : 'Something went wrong'}</Heading>
      <p>Nothing you saved has been removed. Loading the page again usually fixes it.</p>
      <div>
        <button type="button" className="sky-btn sky-btn-sun" onClick={() => window.location.reload()}>Load again</button>
        {!inTab && <a className="sky-btn sky-btn-line" href="/">Go to the home page</a>}
      </div>
    </div>
  );
};
