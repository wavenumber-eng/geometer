#include "step_read_status.h"
#include <Message.hxx>
#include <Message_Messenger.hxx>
#include <Message_Printer.hxx>
#include <STEPCAFControl_Reader.hxx>

#include <mutex>
#include <string_view>
#include <thread>

namespace geometer
{
namespace
{
// OCCT 8.0.1 returns RetFail for both rejected syntax and Standard_Failure.
// Only the parser emits StepFile_Interrupt's error on a syntax rejection.
class StepSyntaxDiagnostic final : public Message_Printer
{
  public:
    mutable bool syntax_error = false;

  protected:
    const std::thread::id reading_thread_ = std::this_thread::get_id();
    void send(const TCollection_AsciiString& message, Message_Gravity gravity) const override
    {
        if (std::this_thread::get_id() == reading_thread_ && gravity == Message_Fail &&
            std::string_view(message.ToCString()).find("**** ERR StepFile :") !=
                std::string_view::npos)
            syntax_error = true;
    }
};
struct ReadingDiagnostics
{
    occ::handle<StepSyntaxDiagnostic> printer = new StepSyntaxDiagnostic;
    ReadingDiagnostics()
    {
        Message::DefaultMessenger()->AddPrinter(printer);
    }
    ~ReadingDiagnostics()
    {
        Message::DefaultMessenger()->RemovePrinter(printer);
    }
};
} // namespace
StepReadStatus read_step_stream(STEPCAFControl_Reader& reader, const char* name,
                                std::istream& input)
{
    static std::mutex read_mutex;
    const std::lock_guard<std::mutex> lock(read_mutex);
    ReadingDiagnostics diagnostics;
    auto status = reader.ReadStream(name, input);
    if (input.bad())
        return StepReadStatus::reader_failure;
    if (status == IFSelect_RetDone)
        return StepReadStatus::ok;
    if (status == IFSelect_RetFail && diagnostics.printer->syntax_error)
        return StepReadStatus::invalid_model;
    return StepReadStatus::reader_failure;
}
} // namespace geometer
