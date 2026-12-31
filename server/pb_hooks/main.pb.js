/// <reference path="../pb_data/types.d.ts" />
// Requests that come in through the Cloudflare Tunnel carry Cf-Connecting-Ip. The administrator works from the
// home network only, so the admin password is of no use to anyone on the internet.
routerUse((e) => {
  if (e.request.header.get('Cf-Connecting-Ip') && e.hasSuperuserAuth()) throw new ForbiddenError('Administration is only possible from the home network.');
  return e.next();
});

onRecordAuthRequest((e) => {
  if (e.requestInfo().headers['cf_connecting_ip']) throw new ForbiddenError('Administration is only possible from the home network.');
  e.next();
}, '_superusers');

// Checked before the password is, so that from the internet a right and a wrong password look the same.
onRecordAuthWithPasswordRequest((e) => {
  if (e.requestInfo().headers['cf_connecting_ip']) throw new ForbiddenError('Administration is only possible from the home network.');
  e.next();
}, '_superusers');

// PocketBase would attach a new provider to whichever account has the same email. Some providers let people
// set any email, so only a provider that is already linked may open an existing account.
onRecordAuthWithOAuth2Request((e) => {
  e.createData = {};      // nothing the browser sends may describe the new account: it could claim anyone's email
  if (e.record) {
    try {
      $app.findFirstExternalAuthByExpr($dbx.hashExp({ collectionRef: e.collection.id, recordRef: e.record.id, provider: e.providerName, providerId: e.oAuth2User.id }));
    } catch (err) {
      throw new BadRequestError('This email already has an account. Sign in the way you did the first time.');
    }
  }
  // Microsoft does not check the address it reports, so it is never kept: it could be used to block its real owner.
  // Every sign-in, because PocketBase fills in a missing address the next time round.
  if (e.providerName === 'microsoft') e.oAuth2User.email = '';
  e.next();
}, 'users');

// The answer of a sign-in provider goes back to the game's own page (see signIn in src/account.js). PocketBase would
// show a page under /_/ instead, which is not reachable from the internet.
routerUse((e) => {
  const url = e.request.url;
  if (e.request.method === 'GET' && url.path === '/api/oauth2-redirect') return e.redirect(302, url.query().get('state').startsWith('page.') ? '/?' + url.rawQuery : '/');
  return e.next();
});
