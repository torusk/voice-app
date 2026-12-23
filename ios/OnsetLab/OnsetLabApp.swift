import SwiftUI

@main
struct OnsetLabApp: App {
    @State private var store = AppStore()

    var body: some Scene {
        WindowGroup {
            TabView(selection: $store.selectedTab) {
                DiagnosisView()
                    .tabItem {
                        Label(store.s.tabDiagnosis, systemImage: "waveform")
                    }
                    .tag(AppTab.diagnosis)

                PracticeView()
                    .tabItem {
                        Label(store.s.tabPractice, systemImage: "book")
                    }
                    .tag(AppTab.practice)

                HistoryView()
                    .tabItem {
                        Label(store.s.tabHistory, systemImage: "clock")
                    }
                    .tag(AppTab.history)
            }
            .tint(EditorialTheme.accent(for: store.mode))
            .environment(store)
            .preferredColorScheme(.light)
            .sheet(isPresented: $store.showSettingsSheet) {
                SettingsSheetView()
                    .environment(store)
                    .presentationDetents([.medium, .large])
            }
        }
    }
}
