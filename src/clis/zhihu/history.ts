import { cli, Strategy } from '../../registry.js';
import { AuthRequiredError } from '../../errors.js';

cli({
  site: 'zhihu',
  name: 'history',
  description: '获取知乎最近浏览记录',
  domain: 'www.zhihu.com',
  strategy: Strategy.COOKIE,
  args: [
    { name: 'limit', type: 'int', default: 20, help: '返回数量，默认 20 条' },
    { name: 'page', type: 'int', default: 1, help: '页码，默认第 1 页' },
  ],
  columns: ['title', 'author', 'time', 'type', 'url'],
  func: async (page, kwargs) => {
    const limit = Number(kwargs.limit) || 20;
    const pageNum = Number(kwargs.page) || 1;
    const offset = (pageNum - 1) * limit;

    const result = await page.evaluate(`
      async () => {
        const resp = await fetch(
          'https://www.zhihu.com/api/v4/unify-consumption/read_history?limit=' + ${limit} + '&offset=' + ${offset},
          {
            credentials: 'include',
            headers: {
              'Referer': 'https://www.zhihu.com/recent-viewed'
            }
          }
        );
        if (!resp.ok) return { error: resp.status };
        return await resp.json();
      }
    `);

    if (!result || result.error) {
      throw new AuthRequiredError('www.zhihu.com', '无法获取浏览记录，请确保已登录知乎账号');
    }

    const items = result.data || [];
    return items.map((item: any) => {
      const d = item.data || {};
      const content = d.content || {};
      const header = d.header || {};
      const extra = d.extra || {};
      const action = d.action || {};

      return {
        title: header.title || '',
        author: content.author_name || '',
        time: extra.read_time ? new Date(extra.read_time * 1000).toLocaleString() : '',
        type: extra.content_type || '',
        url: action.url || ''
      };
    });
  },
});
