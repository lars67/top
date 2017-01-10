Ext.define('top.view.login.SignInController', {
  extend: 'Ext.app.ViewController',
  alias: 'controller.login-signin',
  loginText: 'Signin...',


  clearErrorText: function() {
    this.lookupReference('error').setValue('');
  },

  shakeForm : function(err) {
    var w = this.view.down('form'),
        x0= w.getX(), offset = 30, offset2 = 15, d = 80;
    this.lookupReference('error').setVisible(true);
    this.lookupReference('error').setValue('<span style="color:#FF0000">' + err + '</span>');
    w.animate( { to: {x:x0-offset}, duration:d } )
        .animate( { to: {x:x0+offset}, duration:d } )
        .animate( { to: {x:x0-offset}, duration:d } )
        .animate( { to: {x:x0+offset2}, duration:d } )
        .animate( { to: {x:x0-offset2}, duration:d } )
        .animate( { to: {x:x0}, duration:d})
  },

  validateField: function(field) {
    field.next().validate();
  },

  hideForm : function() {
    var w = this.view.down('form');
    w.animate( { to: {opaque:0}, duration:500 } )
  },

  onSignInClick: function() {
    var me = this, w = this.view.down('form'),
      values = w.getForm().getValues();
      delete values.password2;
    top.app.getController("MainController")
        .loginService.signin(values)
        .then(function (rez) {
          me.hideForm();
          CONTROLLER.showView('top.view.login.Confirm', {description:rez});
          Ext.util.Cookies.set("user_login", values.login);
        },
        function(err){
          w.unmask();
          me.shakeForm('Problem with request '+err);
        });

  },

  beforeShowListener: function() {
      this.lookupReference('countries').store.load(CONTROLLER.serverFiles.countries);
  }

});

Ext.define('top.view.login.AdvancedVType', {
  override: 'Ext.form.field.VTypes',
  password: function(val, field) {
    if (field.initialPassField) {
      var pwd = field.up('form').down('#' + field.initialPassField);
      return (val == pwd.getValue());
    }
    return true;
  },

  passwordText: 'Passwords do not match'
});