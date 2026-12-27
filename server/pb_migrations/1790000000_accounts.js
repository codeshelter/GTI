/// <reference path="../pb_data/types.d.ts" />
// Players sign in through a provider only, and each owns exactly one save.
migrate((app) => {
  const users = app.findCollectionByNameOrId('users');
  users.passwordAuth.enabled = false;
  users.otp.enabled = false;
  users.createRule = '@request.context = "oauth2"';
  users.updateRule = null;
  users.fields.getByName('email').required = false;      // not every provider's address is kept
  users.oauth2.enabled = true;
  users.oauth2.mappedFields.name = 'name';
  users.oauth2.mappedFields.avatarURL = '';      // no pictures: store as little as possible
  app.save(users);

  const mine = 'owner = @request.auth.id';
  app.save(new Collection({
    type: 'base', name: 'saves',
    listRule: mine, viewRule: mine, deleteRule: mine,
    createRule: '@request.auth.id != "" && owner = @request.auth.id && rev = 1',
    // `rev` must go up, so a device holding an older copy is refused instead of overwriting
    updateRule: mine + ' && @request.body.owner:isset = false && @request.body.rev > rev',
    fields: [
      { type: 'relation', name: 'owner', collectionId: users.id, required: true, maxSelect: 1, cascadeDelete: true },
      { type: 'json', name: 'data', required: true, maxSize: 20000 },
      { type: 'number', name: 'rev', required: true, onlyInt: true, min: 1 },
      { type: 'autodate', name: 'updated', onCreate: true, onUpdate: true },
    ],
    indexes: ['CREATE UNIQUE INDEX idx_saves_owner ON saves (owner)'],
  }));

  const s = app.settings();
  s.meta.appName = 'Nusa Kirana';
  s.trustedProxy.headers = ['CF-Connecting-IP'];
  s.rateLimits.enabled = true;
  app.save(s);
});
