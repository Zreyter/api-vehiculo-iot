package io.vehiculoiot.usuarios;

import android.view.View;
import android.view.autofill.AutofillValue;
import android.widget.EditText;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.android.controller.ActivityController;
import org.robolectric.annotation.Config;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk={26,35})
public class LoginAutofillTest {
    @Test public void standardAutofillValuesPopulateBothFieldsWithoutRecreatingThem() {
        try(ActivityController<MainActivity> controller=Robolectric.buildActivity(MainActivity.class).setup()) {
            MainActivity activity=controller.get();
            EditText email=activity.findViewById(R.id.login_email);
            EditText password=activity.findViewById(R.id.login_password);
            assertNotNull(email); assertNotNull(password);
            assertEquals(View.IMPORTANT_FOR_AUTOFILL_YES,email.getImportantForAutofill());
            assertEquals(View.IMPORTANT_FOR_AUTOFILL_YES,password.getImportantForAutofill());
            assertArrayEquals(new String[]{View.AUTOFILL_HINT_USERNAME,View.AUTOFILL_HINT_EMAIL_ADDRESS},email.getAutofillHints());
            // Android 15 puede agregar "passwordAuto" además de la indicación explícita.
            assertTrue(java.util.Arrays.asList(password.getAutofillHints()).contains(View.AUTOFILL_HINT_PASSWORD));
            email.autofill(AutofillValue.forText("usuario@example.test"));
            password.autofill(AutofillValue.forText("test-only-password"));
            assertEquals("usuario@example.test",email.getText().toString());
            assertEquals("test-only-password",password.getText().toString());
            assertSame(email,activity.findViewById(R.id.login_email));
            assertSame(password,activity.findViewById(R.id.login_password));
        }
    }
    @Test public void websiteCredentialAssociationIsValidJson() throws Exception {
        try(ActivityController<MainActivity> controller=Robolectric.buildActivity(MainActivity.class).setup()) {
            org.json.JSONArray statements=new org.json.JSONArray(controller.get().getString(R.string.asset_statements));
            assertEquals("https://vehiculo-iot.vercel.app",statements.getJSONObject(0).getJSONObject("target").getString("site"));
            assertEquals("delegate_permission/common.get_login_creds",statements.getJSONObject(0).getJSONArray("relation").getString(0));
        }
    }
    @Test public void credentialsUseSameResourceIdsWhenLoginScreenIsRebuilt() throws Exception {
        try(ActivityController<MainActivity> controller=Robolectric.buildActivity(MainActivity.class).setup()) {
            MainActivity activity=controller.get();
            java.lang.reflect.Method login=MainActivity.class.getDeclaredMethod("login"); login.setAccessible(true);
            int email=activity.findViewById(R.id.login_email).getId(), password=activity.findViewById(R.id.login_password).getId();
            login.invoke(activity);
            assertEquals(email,activity.findViewById(R.id.login_email).getId());
            assertEquals(password,activity.findViewById(R.id.login_password).getId());
        }
    }
}
