package io.vehiculoiot.usuarios;

import android.view.View;
import android.view.autofill.AutofillValue;
import android.widget.EditText;
import android.widget.Button;
import android.os.CancellationSignal;
import androidx.credentials.CredentialManagerViewHandler;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.PasswordCredential;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.android.controller.ActivityController;
import org.robolectric.annotation.Config;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk={26,35,36})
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
    private static final class Picker implements SavedPasswords.Picker {
        SavedPasswords.Callback callback;
        CancellationSignal signal;
        @Override public void choose(android.app.Activity activity,CancellationSignal signal,SavedPasswords.Callback callback) {
            this.callback=callback;this.signal=signal;
        }
    }
    private Picker picker(MainActivity activity)throws Exception {
        Picker picker=new Picker();java.lang.reflect.Field field=MainActivity.class.getDeclaredField("savedPasswordPicker");
        field.setAccessible(true);field.set(activity,picker);return picker;
    }
    private GetCredentialResponse credential() { return new GetCredentialResponse(new PasswordCredential("guardado@example.test","selected-test-password")); }
    private void assertFilled(MainActivity activity) {
        assertEquals("guardado@example.test",((EditText)activity.findViewById(R.id.login_email)).getText().toString());
        assertEquals("selected-test-password",((EditText)activity.findViewById(R.id.login_password)).getText().toString());
    }
    @Test public void nativeCredentialSuggestionsFromEitherFieldFillBothFields() {
        try(ActivityController<MainActivity> controller=Robolectric.buildActivity(MainActivity.class).setup()) {
            MainActivity activity=controller.get();
            for(int id:new int[]{R.id.login_email,R.id.login_password}) {
                ((EditText)activity.findViewById(R.id.login_email)).setText("");
                ((EditText)activity.findViewById(R.id.login_password)).setText("");
                androidx.credentials.PendingGetCredentialRequest pending=CredentialManagerViewHandler.getPendingGetCredentialRequest(activity.findViewById(id));
                assertNotNull(pending);
                assertTrue(pending.getRequest().getCredentialOptions().get(0) instanceof androidx.credentials.GetPasswordOption);
                pending.getCallback().invoke(credential());
                assertFilled(activity);
            }
        }
    }
    @Test public void savedPasswordSelectionSurvivesPauseAndFillsBothOnReturn()throws Exception {
        try(ActivityController<MainActivity> controller=Robolectric.buildActivity(MainActivity.class).setup()) {
            MainActivity activity=controller.get();Picker picker=picker(activity);
            Button button=activity.findViewById(R.id.login_saved_password);button.performClick();
            assertFalse(button.isEnabled());assertNotNull(picker.callback);
            controller.pause();picker.callback.selected(credential());controller.resume();
            assertFilled(activity);assertTrue(button.isEnabled());
        }
    }
    @Test public void cancellingSavedPasswordSelectionPreservesTypedAccess()throws Exception {
        try(ActivityController<MainActivity> controller=Robolectric.buildActivity(MainActivity.class).setup()) {
            MainActivity activity=controller.get();Picker picker=picker(activity);
            EditText email=activity.findViewById(R.id.login_email),password=activity.findViewById(R.id.login_password);
            email.setText("manual@example.test");password.setText("manual-test-password");
            Button button=activity.findViewById(R.id.login_saved_password);button.performClick();
            picker.callback.failed("Selección cancelada.");
            assertEquals("manual@example.test",email.getText().toString());
            assertEquals("manual-test-password",password.getText().toString());assertTrue(button.isEnabled());
        }
    }
    @Test public void lateCredentialResultsCannotFillARebuiltLoginScreen()throws Exception {
        try(ActivityController<MainActivity> controller=Robolectric.buildActivity(MainActivity.class).setup()) {
            MainActivity activity=controller.get();Picker picker=picker(activity);
            androidx.credentials.PendingGetCredentialRequest old=CredentialManagerViewHandler.getPendingGetCredentialRequest(activity.findViewById(R.id.login_email));
            activity.findViewById(R.id.login_saved_password).performClick();
            java.lang.reflect.Method login=MainActivity.class.getDeclaredMethod("login");login.setAccessible(true);login.invoke(activity);
            assertTrue(picker.signal.isCanceled());
            picker.callback.selected(credential());old.getCallback().invoke(credential());
            assertEquals("",((EditText)activity.findViewById(R.id.login_email)).getText().toString());
            assertEquals("",((EditText)activity.findViewById(R.id.login_password)).getText().toString());
        }
    }
}
