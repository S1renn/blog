import assert from 'node:assert/strict';
import test from 'node:test';
import { identifyRepository, REPOSITORY_ID, API, isPost, loadPosts, splitTitle, request } from '../assets/data.js';

const fakeRepo = {id:REPOSITORY_ID, full_name:'example-owner/blog',
  owner:{id:42,login:'example-owner',type:'User'}};

test('only accept ownership data for the configured repository', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => Response.json({...fakeRepo,id:0}));
  await assert.rejects(identifyRepository(), /verify/);
  mock.mock.mockImplementation(async (url, options) => {
    assert.equal(url.href, 'https://api.github.com/repositories/' + REPOSITORY_ID);
    assert.equal(options.headers.Authorization, undefined);
    return Response.json(fakeRepo);
  });
  await identifyRepository();
  assert.equal(API, 'https://api.github.com/repos/example-owner/blog');
});

const sample = {
  user: {id:42, login:'example-owner'}, author_association:'OWNER',
  repository_url:'https://api.github.com/repos/example-owner/blog', labels:[{name:'post'}], state:'open', number:2
};

test('only owner-authored, labelled, non-PR issues are posts', () => {
  assert.equal(isPost(sample),true);
  for (const change of [
    {user:{login:'example-owner', id:12}}, {author_association:'MEMBER'}, {number:1},
    {labels:[]}, {labels:null}, {pull_request:{}}, {repository_url:API+'2'}, {state:'draft'}
  ]) assert.ok(!isPost({...sample,...change}));
});

test('check results even when the API ignores filters, including later pages', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    const first = url.searchParams.get('page') === '1';
    return Response.json(first ? [sample,{...sample,number:3,state:'closed'}] :
      [{...sample, number:4, user:{id:2}}, {...sample, number:5}],
      {headers:first?{Link:'<https://api.github.com/>; rel="next"'}:{}});
  });
  assert.deepEqual((await loadPosts()).map(p=>p.number),[5,2]);
  assert.deepEqual((await loadPosts('mock')).map(p=>p.number),[5,3,2]);
});

test('reject unrelated endpoints before sending any request', async t => {
  const network = t.mock.method(globalThis,'fetch');
  await assert.rejects(request('https://example.org/'), /Invalid/);
  await assert.rejects(request('/repos/example-owner/example'), /Invalid/);
  assert.equal(network.mock.callCount(),0);
});

test('titles from the GitHub editor work with or without a category', () => {
  assert.deepEqual(splitTitle('[FPGA] Clock signals'), {tag:'FPGA',title:'Clock signals'});
  assert.deepEqual(splitTitle('A quick update'), {tag:'Notes',title:'A quick update'});
});
