import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

// A local in-memory cache to store loaded external stylesheet CSS texts across PDF generations.
const cssCache = new Map<string, string>();

const getStyleSheetText = async (sheet: CSSStyleSheet): Promise<string> => {
  const node = sheet.ownerNode;
  if (!node) return '';

  // Case 1: Inline <style> block is cached natively in memory, so we can fetch its raw content instantly.
  if (node instanceof HTMLStyleElement) {
    return node.textContent || '';
  }

  // Case 2: External stylesheet via compiled css <link /> tag.
  if (node instanceof HTMLLinkElement && node.href) {
    const cached = cssCache.get(node.href);
    if (cached !== undefined) return cached;

    try {
      const res = await fetch(node.href);
      if (res.ok) {
        const text = await res.text();
        cssCache.set(node.href, text);
        return text;
      }
    } catch (e) {
      console.warn("Could not retrieve link stylesheet securely for translation:", node.href, e);
    }
  }

  // Fallback: rule extraction ONLY if we have very brief rules, to guard performance
  try {
    if (sheet.cssRules && sheet.cssRules.length < 150) {
      return Array.from(sheet.cssRules).map(r => r.cssText).join('\n');
    }
  } catch (e) {
    // Cross-origin rules throwing security exception
  }

  return '';
};

export const generatePDF = async (elementId: string, fileName: string): Promise<string | null> => {
  const element = document.getElementById(elementId);
  if (!element) {
    console.error(`PDF Generation Error: Element with id "${elementId}" not found in DOM.`);
    return null;
  }

  // To temporarily swap styles without polluting the user's experience
  const temporaryStyleEls: HTMLStyleElement[] = [];
  const disabledOriginalSheets: CSSStyleSheet[] = [];

  try {
    // 1. Direct high-speed pre-cleaning of oklch/oklab styles
    const sheets = Array.from(document.styleSheets);
    for (const sheet of sheets) {
      try {
        const cssText = await getStyleSheetText(sheet);
        if (!cssText) continue;

        if (cssText.includes('oklch') || cssText.includes('oklab')) {
          // Translate oklch/oklab to standard rgb/rgba formulas
          const cleanedText = cssText
            .replace(/oklch\([^)]+\)/g, (match) => {
              const alphaParts = match.split('/');
              const alpha = alphaParts.length > 1 ? alphaParts[1].replace(')', '').trim() : null;
              
              const cleanMatch = match.replace('oklch(', '').replace(')', '');
              const parts = cleanMatch.split('/').shift()?.trim().split(/\s+/) || [];
              
              if (parts.length > 0) {
                const lStr = parts[0];
                let l = parseFloat(lStr);
                if (lStr.includes('%')) l /= 100;
                
                // Dark slate
                if (l < 0.3) {
                  return alpha ? `rgba(15, 23, 42, ${alpha})` : 'rgb(15, 23, 42)';
                }
                // Light paper
                if (l > 0.85) {
                  return alpha ? `rgba(248, 250, 252, ${alpha})` : 'rgb(248, 250, 252)';
                }
                // Middle contrast gray
                const cStr = parts[1];
                if (cStr && parseFloat(cStr) < 0.02) {
                  return alpha ? `rgba(100, 116, 139, ${alpha})` : 'rgb(100, 116, 139)';
                }
              }
              // Stellar Indigo brand colors
              return alpha ? `rgba(79, 70, 229, ${alpha})` : 'rgb(79, 70, 229)';
            })
            .replace(/oklab\([^)]+\)/g, 'rgb(79, 70, 229)');

          // Spawn clear replacement style block
          const tempStyleStyle = document.createElement('style');
          tempStyleStyle.setAttribute('data-html2canvas-cleaned', 'true');
          tempStyleStyle.textContent = cleanedText;
          document.head.appendChild(tempStyleStyle);
          temporaryStyleEls.push(tempStyleStyle);

          // Disable parent stylesheet
          sheet.disabled = true;
          disabledOriginalSheets.push(sheet);
        }
      } catch (e) {
        // Safe fallback for cross-origin or restricted stylesheet access
      }
    }

    // 2. Perform the high-resolution render with html2canvas
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff', // Clean white printable background
      onclone: (clonedDocument) => {
        const targetElement = clonedDocument.getElementById(elementId);
        if (targetElement) {
          // Propagate nested displays blockwards to secure layout clarity in rendering viewport
          let current: HTMLElement | null = targetElement;
          while (current && current !== clonedDocument.body) {
            current.style.display = 'block';
            current.style.visibility = 'visible';
            current.style.opacity = '1';
            current.style.height = 'auto';
            current.style.width = 'auto';
            current.style.position = 'relative';
            current.style.overflow = 'visible';
            current.style.transform = 'none';
            current = current.parentElement;
          }

          targetElement.style.position = 'relative';
          targetElement.style.left = '0';
          targetElement.style.top = '0';
          targetElement.style.opacity = '1';
          targetElement.style.display = 'block';
          targetElement.style.visibility = 'visible';
          targetElement.style.width = '800px';
          targetElement.style.padding = '40px';
          targetElement.style.backgroundColor = '#ffffff';
          targetElement.style.color = '#000000';
        }
      }
    });

    const imgData = canvas.toDataURL('image/png');
    
    // 3. Assemble document PDF
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'px',
      format: [canvas.width, canvas.height],
    });

    pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
    pdf.save(`${fileName}.pdf`);
    
    return imgData;
  } catch (error) {
    console.error("PDF generation failed:", error);
    return null;
  } finally {
    // 4. Restore original stylesheets and clean up temporary tags instantly
    temporaryStyleEls.forEach(el => el.remove());
    disabledOriginalSheets.forEach(sheet => {
      sheet.disabled = false;
    });
  }
};


