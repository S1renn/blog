import assert from 'node:assert/strict';
import test from 'node:test';
import { API, isPost, loadPosts, splitTitle, request } from '../assets/data.js';

const sample = {
  user: {id:194075336, login:'S1renn'}, author_association:'OWNER',
  repository_url:API, labels:[{name:'post'}], state:'open', number:2
};

test('only owner-authored, labelled, non-PR issues are posts', () => {
  assert.equal(isPost(sample),true);
  for (const change of [
    {user:{login:'S1renn', id:12}}, {author_association:'MEMBER'}, {number:1},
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
  await assert.rejects(request('/repos/S1renn/example'), /Invalid/);
  assert.equal(network.mock.callCount(),0);
});

test('titles from the GitHub editor work with or without a category', () => {
  assert.deepEqual(splitTitle('[FPGA] Clock signals'), {tag:'FPGA',title:'Clock signals'});
  assert.deepEqual(splitTitle('A quick update'), {tag:'Notes',title:'A quick update'});
});
