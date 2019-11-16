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
    //w.animate( { to: {opaque:0}, duration:500 } )
    w.destroy();
  },

  onSignInClick: function() {
    var me = this, w = this.view.down('form'),
    values = w.getForm().getValues();

    if (w.isValid()) {
      if (isNaN(values.country_id)) {
        var c = me.lookupReference('country_id').store.find('countryName', values.country_id)
        if (!c) {
          me.lookupReference('country_id').setValue('')
          return;
        }
        values.country_id = c.countryCode;
      }
      delete values.pwd2;
      var psService = Ext.create('top.service.PSService');
      psService.signin(values, function (isOk, msg) {
        if (isOk) {
          me.hideForm();
          Ext.Msg.alert('Registration', msg);
          Ext.defer(function () {
            window.location.reload(true);
          }, 3000)
        } else {
          w.unmask();
          me.shakeForm('Error: ' +  msg);
        }
      })
    }
  },

  onSignTest: function() {
    var val = this.view.down('form');
    var val = {
      country: "Denmark",
      mail: "victor_tci@mail.ru",//email
      name: "test7",//firstName
      second_name: "test7",//lastName
      login: "test7",
      pwd: "test7"//password
    }
    var psService = Ext.create('top.service.PSService');
    psService.signin(val, function(isOk, msg){
      if (isOk) {
        me.hideForm();
        Ext.Msg.alert('Registration', msg);
      } else {
        w.unmask();
        me.shakeForm('Problem with request '+err);
      }
    });

  },

  beforeShowListener: function() {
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

