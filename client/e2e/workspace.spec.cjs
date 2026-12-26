const { test: base, expect } = require('@playwright/test');
const fixture = require('../../server/scripts/fixture');

const test = base.extend({
  app: [async ({}, use) => {
    const server = await fixture();
    try { await use(server); } finally { await server.close(); }
  }, { scope:'worker' }],
  baseURL: async ({app}, use) => use(app.url),
});

test.beforeEach(async ({page}) => {
  await page.goto('/login');
  await expect(page.getByRole('button',{name:'Try live demo'})).toBeVisible();
});

async function demo(page) {
  await page.getByRole('button',{name:'Try live demo'}).click();
  await expect(page.getByText('Profile Snapshot')).toBeVisible();
}

test('theme survives reload, registration view and demo sign-out', async ({page}) => {
  await page.emulateMedia({colorScheme:'light'});
  await page.reload();
  const toggle = page.getByRole('button',{name:'Dark mode'});
  await toggle.click();
  await page.reload();
  await expect(toggle).toHaveAttribute('aria-pressed','true');
  await page.getByText('Create one').click();
  await expect(page.getByRole('heading',{name:'Create account'})).toBeVisible();
  await page.getByRole('link',{name:'Sign in'}).click();
  await demo(page);
  await page.getByRole('button',{name:'Exit demo'}).click();
  await expect(page).toHaveURL(/login$/);
  await expect(toggle).toHaveAttribute('aria-pressed','true');
});

test('practice log persists across refresh', async ({page}) => {
  await demo(page);
  await page.getByRole('link',{name:'DSA Tracker',exact:true}).click();
  const add = page.getByRole('button',{name:'Add problem',exact:true});
  await add.click();
  await page.getByLabel('Problem title').fill('Window practice');
  await add.click();
  await expect(page.getByText('Window practice',{exact:true})).toBeVisible();
  await page.reload();
  await expect(page.getByText('Window practice',{exact:true})).toBeVisible();
});

test('roadmap checklist and company questions stay connected', async ({page}) => {
  await demo(page);
  await page.getByText('Plan my week').click();
  await page.getByRole('button',{name:'Generate roadmap'}).click();
  const first = page.getByRole('checkbox',{name:/Day 1/});
  await expect(first).toBeEnabled();
  await first.click();
  await expect(page.getByText('1 of 7 complete')).toBeVisible();
  await page.reload();
  await expect(first).toBeChecked();
  await page.getByText('View TCS questions').click();
  await expect(page).toHaveURL(/questions\?company=TCS/);
  await expect(page.getByRole('button',{name:'TCS',exact:true})).toBeVisible();
});

test('navigation fits the viewport and renders every workspace page', async ({page}) => {
  await demo(page);
  for(const [name,heading] of [['Study Plans','Study plans'],['Question Bank','Question Bank'],
    ['Mock Interview','AI Mock Interview'],['Resume Analyzer','AI Resume Analyzer'],
    ['Profile','Profile'],['DSA Tracker','DSA Tracker'],['Dashboard','Profile Snapshot']]) {
    await page.locator('nav').getByRole('link',{name,exact:true}).click();
    await expect(page.getByRole('heading',{name:heading,exact:true}).first()).toBeVisible();
    expect(await page.evaluate(()=> document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  }
});

test('PDF worker imports selectable text under the production content policy', async ({page}) => {
  await demo(page);
  await page.locator('nav').getByText('Resume Analyzer').click();
  const stream = 'BT /F1 12 Tf 40 700 Td (Sample candidate) Tj ET';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream',
  ];
  let pdf = '%PDF-1.4\n';
  let xref = 'xref\n0 6\n0000000000 65535 f \n';
  objects.forEach((object,i)=>{
    xref += String(pdf.length).padStart(10,'0')+' 00000 n \n';
    pdf += (i+1)+' 0 obj\n'+object+'\nendobj\n';
  });
  pdf += xref+'trailer\n<< /Root 1 0 R /Size 6 >>\nstartxref\n'+pdf.length+'\n%%EOF';
  await page.getByLabel('Upload PDF').setInputFiles({
    name:'example.pdf', mimeType:'application/pdf', buffer:Buffer.from(pdf),
  });
  await expect(page.getByLabel('Resume Text')).toHaveValue('Sample candidate');
});
