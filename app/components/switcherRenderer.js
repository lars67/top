Ext.define('top.components.switcherRender',  {
  statics: {
    renderer: function (v, meta, record) {
      return '<div class="toogler view">' +
          '<div class="switcher_r switcher_f" > ' +
          '<input type="checkbox" id="' + record.data.name.replace(/\s/g, '_') + '" class="checkbox"' + (v ? ' checked ' : '') + '>' +
          '<div class="knobs"></div><div class="layer"></div> ' +
          '</div></div>';
    }
  }
});


