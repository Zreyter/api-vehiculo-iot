package io.vehiculoiot.usuarios;

import android.app.Activity;
import android.content.MutableContextWrapper;
import android.os.CancellationSignal;
import android.view.View;
import androidx.core.content.ContextCompat;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CredentialManagerViewHandler;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.GetPasswordOption;
import androidx.credentials.PendingGetCredentialRequest;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.GetCredentialProviderConfigurationException;
import androidx.credentials.exceptions.NoCredentialException;
import kotlin.Unit;
import java.util.function.Consumer;

/** El proveedor conserva las contraseñas. Esta clase solo entrega la selección del usuario. */
final class SavedPasswords {
    interface Callback {
        void selected(GetCredentialResponse response);
        void failed(String message);
    }
    interface Picker { void choose(Activity activity,CancellationSignal signal,Callback callback); }

    static GetCredentialRequest request() {
        return new GetCredentialRequest.Builder().addCredentialOption(new GetPasswordOption()).build();
    }

    static void attach(View field,Consumer<GetCredentialResponse> selected) {
        // Android 15/16 entrega las sugerencias de credenciales por este callback.
        CredentialManagerViewHandler.setPendingGetCredentialRequest(field,
                new PendingGetCredentialRequest(request(),response -> { selected.accept(response); return Unit.INSTANCE; }));
    }

    static void choose(Activity activity,CancellationSignal signal,Callback callback) {
        try {
            CredentialManager.create(activity).getCredentialAsync(new MutableContextWrapper(activity),request(),signal,
                    ContextCompat.getMainExecutor(activity),new CredentialManagerCallback<GetCredentialResponse,GetCredentialException>() {
                        @Override public void onResult(GetCredentialResponse result) { callback.selected(result); }
                        @Override public void onError(GetCredentialException error) {
                            if (error instanceof GetCredentialCancellationException) callback.failed("Selección cancelada. Puedes continuar escribiendo.");
                            else if (error instanceof NoCredentialException) callback.failed("No hay contraseñas disponibles para esta app en el proveedor. Puedes escribir tu acceso.");
                            else if (error instanceof GetCredentialProviderConfigurationException) callback.failed("No hay un proveedor de contraseñas disponible. Revisa el gestor de contraseñas de Android.");
                            else callback.failed("No se pudo recuperar la contraseña guardada. Puedes intentarlo otra vez o escribir tu acceso.");
                        }
                    });
        } catch (RuntimeException error) {
            callback.failed("No se pudo abrir el selector de contraseñas. Puedes escribir tu acceso.");
        }
    }
}
