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

// PocketBase would attach a new provider to whichever account has the same email. Some providers let people
// set any email, so only a provider that is already linked may open an existing account.
onRecordAuthWithOAuth2Request((e) => {
  if (e.record) {
    try {
      $app.findFirstExternalAuthByExpr($dbx.hashExp({ collectionRef: e.collection.id, recordRef: e.record.id, provider: e.providerName, providerId: e.oAuth2User.id }));
    } catch (err) {
      throw new BadRequestError('This email already has an account. Sign in the way you did the first time.');
    }
  }
  e.next();
}, 'users');
