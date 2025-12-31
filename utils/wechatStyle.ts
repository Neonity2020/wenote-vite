// WeChat Official Account requires inline styles.
// Optimized for a compact, professional "New Media" aesthetic.

const theme = {
  headingColor: '#000000',
  textColor: '#333333',
  boldColor: '#000000',
  secondaryTextColor: '#555555',
  quoteBorder: '#222222',
};

const headingFontStack = "'PingFang SC', -apple-system, 'SF Pro Text', 'Helvetica Neue', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif";
const bodyFontStack = "-apple-system, BlinkMacSystemFont, 'Helvetica Neue', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif";

export const convertToWeChatHtml = (html: string): string => {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  const wrapper = doc.createElement('section');
  wrapper.style.fontFamily = bodyFontStack;
  wrapper.style.fontSize = '15px'; 
  wrapper.style.lineHeight = '1.65'; 
  wrapper.style.color = theme.textColor;
  wrapper.style.textAlign = 'justify'; 
  wrapper.style.padding = '25px 20px'; 
  wrapper.style.backgroundColor = '#ffffff';
  wrapper.style.wordBreak = 'break-word';

  while (doc.body.firstChild) {
    wrapper.appendChild(doc.body.firstChild);
  }
  doc.body.appendChild(wrapper);

  // Compact & Refined Headings
  doc.querySelectorAll<HTMLElement>('h1, h2, h3, h4').forEach(el => {
    el.style.fontFamily = headingFontStack;
    el.style.color = theme.headingColor;
    el.style.fontWeight = '300'; 
    el.style.lineHeight = '1.3';
    el.style.letterSpacing = '0.04em'; 
  });

  doc.querySelectorAll<HTMLElement>('h1').forEach(el => {
    el.style.fontSize = '26px';
    el.style.marginTop = '1.2em';
    el.style.marginBottom = '0.6em';
  });

  doc.querySelectorAll<HTMLElement>('h2').forEach(el => {
    el.style.fontSize = '21px';
    el.style.marginTop = '1em';
    el.style.marginBottom = '0.5em';
    el.style.borderBottom = '1px solid #f0f0f0';
    el.style.paddingBottom = '6px';
  });

  doc.querySelectorAll<HTMLElement>('h3').forEach(el => {
    el.style.fontSize = '18px';
    el.style.marginTop = '0.9em';
    el.style.marginBottom = '0.4em';
  });

  // Paragraphs
  doc.querySelectorAll<HTMLElement>('p').forEach(el => {
    el.style.marginBottom = '0.8em'; 
    el.style.marginTop = '0';
  });

  // Blockquotes
  doc.querySelectorAll<HTMLElement>('blockquote').forEach(el => {
    el.style.borderLeft = `3px solid ${theme.quoteBorder}`;
    el.style.color = theme.secondaryTextColor;
    el.style.padding = '8px 0 8px 18px';
    el.style.margin = '1.2em 0';
    el.style.fontSize = '14px';
    el.style.backgroundColor = '#fbfbfb';
  });

  // Lists - Using standard list-item display for compatibility
  // Increased padding to 32px to ensure double-digit numbers are not truncated
  doc.querySelectorAll<HTMLElement>('ul').forEach(el => {
    el.style.paddingLeft = '32px'; 
    el.style.marginBottom = '0.8em';
    el.style.listStyleType = 'disc';
    el.style.listStylePosition = 'outside';
  });

  doc.querySelectorAll<HTMLElement>('ol').forEach(el => {
    el.style.paddingLeft = '32px'; 
    el.style.marginBottom = '0.8em';
    el.style.listStyleType = 'decimal';
    el.style.listStylePosition = 'outside';
  });
  
  doc.querySelectorAll<HTMLElement>('li').forEach(el => {
    el.style.marginBottom = '6px';
    el.style.display = 'list-item'; 
    el.style.lineHeight = '1.65'; // Ensure this matches wrapper for vertical marker alignment
    el.style.paddingLeft = '4px'; // Tiny nudge for text away from marker
  });

  // Images
  doc.querySelectorAll<HTMLElement>('img').forEach(el => {
    el.style.display = 'block';
    el.style.maxWidth = '100%';
    el.style.height = 'auto';
    el.style.margin = '1.2em auto';
    el.style.borderRadius = '4px';
  });

  return wrapper.innerHTML;
};