Ext.define("top.components.Switcher", {
  extend: "Ext.form.field.Base",
  alias: ['widget.switcher'],
  fieldSubTpl: [
    '<div class="toogler">',
    '<div class="switcher_r switcher_f">',
    '<input type="checkbox" class="checkbox" id="{id}" name="{inputName}" data-ref="inputEl" ',
    '<tpl if="checked"> checked="checked"</tpl>',
    '/>',
    '<div class="knobs"></div>',
    '<div class="layer"></div>',
    '</div>',
    '</div>', {
      compiled: true,
      disableFormats: true
    }
  ],
  isFirst: true,
  listeners: {
    blur: function (chk, event) {
      var grid = chk.up('grid');
      if (grid) {
        eid = grid.selModel.selection.record.data.name.replace(/\s/g, '_');
        var tbool = Ext.get(eid);
        if (tbool) {
          if (tbool.dom.hasAttribute('checked')) {
            if (chk.getValue()) {
              tbool.dom.setAttribute('checked', true);
            } else {
              tbool.dom.removeAttribute('checked');
            }
          }
        }
      }
    },
    focus: function (chk, event) {
      if(this.isFirst) {
        this.inputEl.dom.parentNode.classList.remove('switcher_f');
        this.isFirst= false;
      }
    }
  },
  setRawValue: function (value) {
    var me = this,
        rawValue = me.rawValue;
    value = Ext.valueFrom(value, '');

    me.checked = value === true || value === 'true';
    if (rawValue === undefined || rawValue !== value) {
      me.rawValue = value;

      // Some Field subclasses may not render an inputEl
      if (me.inputEl) {

        me.bindChangeEvents(false);
        me.inputEl.dom.checked = me.checked;
        me.bindChangeEvents(true);
      }
    }

    if (me.rendered && me.reference) {
      me.publishState('rawValue', value);
    }

    return value;
  },

  getRawValue: function () {
    var inputEl = this.inputEl && this.inputEl.dom;
    return inputEl ? inputEl.checked : this.checked;
  },

  setValue: function (checked) {
    var me = this;
    me.callParent(arguments);
    return me;
  },

  getValue: function () {
    var inputEl = this.inputEl && this.inputEl.dom;
    return inputEl ? inputEl.checked : this.checked;
  },
  getSubTplData: function (fieldData) {
    var me = this,
        data;

    data = Ext.apply(me.callParent([fieldData]), {
      checked: !!me.checked,
      inputName: me.name || me.id
    });
    return data;
  },

})
